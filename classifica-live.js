// 1. Constants and DOM references
    const API_BASE_URL = String(
      window.CFR_SITE_CONFIG?.API_BASE_URL || window.API_BASE_URL || "http://127.0.0.1:8000"
    ).replace(/\/+$/, "");
    const DEFAULT_CITY = "roma";
    const USER_ORIGIN_STORAGE_KEY = "CFR_USER_ORIGIN";
    const pageUserOrigins = new Map();
    // Remove addresses saved by older versions, including cities not currently selected.
    try {
      const storage = window.localStorage;
      for (let index = (storage?.length || 0) - 1; index >= 0; index -= 1) {
        const key = storage.key(index);
        if (key === USER_ORIGIN_STORAGE_KEY || key?.startsWith(`${USER_ORIGIN_STORAGE_KEY}:`)) {
          storage.removeItem(key);
        }
      }
    } catch (error) {
      // Storage can be blocked; addresses are only kept in page memory.
    }
    const ONLY_CINEMAS_WITH_DISTANCE_STORAGE_KEY = "CFR_ONLY_CINEMAS_WITH_DISTANCE";
    const ONLY_CINEMAS_WITHOUT_DISTANCE_STORAGE_KEY = "CFR_ONLY_CINEMAS_WITHOUT_DISTANCE";
    const SORT_CINEMAS_BY_DISTANCE_STORAGE_KEY = "CFR_SORT_CINEMAS_BY_DISTANCE";
    const ONLY_CINEMAS_WITH_ADDRESS_STORAGE_KEY = "CFR_ONLY_CINEMAS_WITH_ADDRESS";
    const ONLY_CINEMAS_WITHOUT_ADDRESS_STORAGE_KEY = "CFR_ONLY_CINEMAS_WITHOUT_ADDRESS";
    const SHOW_CINEMA_ADDRESSES_STORAGE_KEY = "CFR_SHOW_CINEMA_ADDRESSES";
    const INCLUDE_PROVINCE_STORAGE_KEY = "CFR_INCLUDE_PROVINCE";
    const VIEW_MODE_STORAGE_KEY = "CFR_VIEW_MODE";
    const VALID_VIEW_MODES = ["compact", "standard", "full"];
    const COMPACT_CINEMA_LIMIT = 2;
    const STANDARD_CINEMA_LIMIT = 5;
    const DUAL_CINEMA_TOGGLE_THRESHOLD = 6;
    const COMPACT_SHOWTIME_LIMIT = 6;
    const COMPACT_VO_LIMIT = 4;
    const COMPACT_PLOT_CHAR_LIMIT = 112;
    const COMPACT_CAST_VISIBLE_COUNT = 4;
    const MOBILE_CARD_LAYOUT_QUERY = "(max-width: 680px), (orientation: landscape) and (max-width: 960px) and (max-height: 500px) and (hover: none) and (pointer: coarse)";
    const SHORT_VIEWPORT_QUERY = "(max-width: 680px), (max-height: 500px)";
    const CANONICAL_COLUMNS = [
      { index: 0, label: "TITOLO", shortLabel: "Titolo", mobileLabel: "Titolo", sortType: "text", defaultDirection: "ascending" },
      { index: 1, label: "PUNTEGGIO", shortLabel: "Punteggio", mobileLabel: "Punteggio", sortType: "number", defaultDirection: "descending" },
      { index: 2, label: "CONSIGLIATO", shortLabel: "Cons.", mobileLabel: "Consigliato", sortType: "text", defaultDirection: "ascending" },
      { index: 3, label: "GENERE", shortLabel: "Genere", mobileLabel: "Genere", sortType: "text", defaultDirection: "ascending" },
      { index: 4, label: "PAESI", shortLabel: "Paesi", mobileLabel: "Paesi", sortType: "text", defaultDirection: "ascending" },
      { index: 5, label: "ANNO", shortLabel: "Anno", mobileLabel: "Anno", sortType: "number", defaultDirection: "descending" },
      { index: 6, label: "DURATA (MINUTI)", shortLabel: "Durata", mobileLabel: "Durata (minuti)", sortType: "number", defaultDirection: "ascending" },
      { index: 7, label: "TRAMA", shortLabel: "Trama", mobileLabel: "Trama", sortType: "text", defaultDirection: "ascending" },
      { index: 8, label: "REGIA", shortLabel: "Regia", mobileLabel: "Regia", sortType: "text", defaultDirection: "ascending" },
      { index: 9, label: "CAST", shortLabel: "Cast", mobileLabel: "Cast", sortType: "text", defaultDirection: "ascending" },
      { index: 10, label: "CINEMA", shortLabel: "Cinema", mobileLabel: "Cinema", sortType: "text", defaultDirection: "ascending" },
      { index: 11, label: "ORARIO", shortLabel: "Orario", mobileLabel: "Orario", sortType: "text", defaultDirection: "ascending" },
    ];
    const GROUPED_COLUMNS = {
      compact: [
        { width: "17.5%", primary: 0, subSorts: [5, 6], label: "Film", align: "left" },
        { width: "10.5%", primary: 1, subSorts: [2], label: "Voto", align: "center" },
        { width: "11.5%", primary: 3, subSorts: [4], label: "Genere", align: "left" },
        { width: "17.5%", primary: 7, subSorts: [], label: "Trama", align: "left" },
        { width: "14%", primary: 8, subSorts: [9], label: "Regia / Cast", align: "left" },
        { width: "29%", primary: 10, subSorts: [11], label: "Cinema e orari", align: "left" },
      ],
      standard: [
        { width: "16.5%", primary: 0, subSorts: [5, 6], label: "Film", align: "left" },
        { width: "10%", primary: 1, subSorts: [2], label: "Voto", align: "center" },
        { width: "11%", primary: 3, subSorts: [4], label: "Genere", align: "left" },
        { width: "17.5%", primary: 7, subSorts: [], label: "Trama", align: "left" },
        { width: "13%", primary: 8, subSorts: [9], label: "Regia / Cast", align: "left" },
        { width: "32%", primary: 10, subSorts: [11], label: "Cinema e orari", align: "left" },
      ],
    };
    const TITLE_COLUMN_CLASS = "sticky-title-column";
    const RANKING_UNAVAILABLE_MESSAGE = "La citt\u00e0 \u00e8 nel catalogo MYmovies, ma oggi non risultano film in programmazione.";
    const LEGACY_DISTANCE_UNAVAILABLE_MESSAGE =
      "Calcolo distanze temporaneamente non disponibile finch\u00e9 l\u2019API non viene aggiornata.";
    const ORIGIN_REQUEST_DEDUP_MS = 1200;
    const FALLBACK_CITIES = [
      { city: "roma", city_label: "Roma" },
      { city: "milano", city_label: "Milano" },
      { city: "napoli", city_label: "Napoli" },
    ];
    const titleElement = document.getElementById("ranking-title");
    const subtitleElement = document.getElementById("ranking-subtitle");
    const updatedElement = document.getElementById("ranking-updated");
    const statusElement = document.getElementById("api-status");
    const apiVersionElement = document.getElementById("api-version");
    const citySelect = document.getElementById("city-select");
    const cityFilter = document.getElementById("city-filter");
    const comboboxResultsContainer = document.getElementById("city-combobox-results");
    const table = document.getElementById("classifica-table");
    const searchInput = document.getElementById("table-search");
    const showtimeStart = document.getElementById("showtime-start");
    const showtimeEnd = document.getElementById("showtime-end");
    const showtimeReset = document.getElementById("showtime-reset");
    const counter = document.getElementById("table-counter");
    const stickyControls = document.getElementById("sticky-controls");
    const tableWrap = document.getElementById("table-wrap");
    const groupedTable = document.getElementById("classifica-grouped-table");
    const groupedColgroup = document.getElementById("grouped-colgroup");
    const groupedThead = document.getElementById("grouped-thead");
    const groupedTbody = document.getElementById("grouped-tbody");
    const filteredEmptyState = document.getElementById("filtered-empty-state");
    const emptyResetButton = document.getElementById("empty-reset-btn");
    const advancedFiltersToggle = document.getElementById("advanced-filters-toggle");
    const advancedFiltersCount = document.getElementById("advanced-filters-count");
    const advancedFiltersPanel = document.getElementById("advanced-filters-panel");
    const mobileDrawerControls = document.getElementById("mobile-drawer-controls");
    const mobileSortActiveBadge = document.getElementById("mobile-sort-active-badge");
    const toggleExpandAllButton = document.getElementById("toggle-expand-all");
    const activeFiltersBar = document.getElementById("active-filters-bar");
    const activeChipsContainer = document.getElementById("active-chips");
    const resetAllFiltersButton = document.getElementById("reset-all-filters");
    const mobileSortBar = document.getElementById("mobile-sort-bar");
    const mobileSortSelect = document.getElementById("mobile-sort-select");
    const mobileSortDirectionButton = document.getElementById("mobile-sort-direction");
    const controlsPrimary = stickyControls?.querySelector?.(".controls-primary") || null;
    const controlGroupShowtimes = stickyControls?.querySelector?.(".control-group--showtimes") || null;
    const controlGroupActions = stickyControls?.querySelector?.(".control-group--actions") || null;
    const viewModeSwitcher = stickyControls?.querySelector?.(".view-mode-switcher") || null;
    const floatingTheadShell = document.getElementById("floating-thead-shell");
    const floatingTheadTrack = document.getElementById("floating-thead-track");
    const floatingTheadTable = document.getElementById("floating-thead-table");
    const floatingTheadContent = document.getElementById("floating-thead-content");
    const modeButtons = typeof document.querySelectorAll === "function"
      ? Array.from(document.querySelectorAll(".mode-btn[data-mode]"))
      : [];
    const tbody = table.tBodies[0];
    const headerCells = Array.from(table.querySelectorAll("thead th[aria-sort]"));
    const sortButtons = Array.from(table.querySelectorAll("thead .sort-button"));
    const CINEMA_COLUMN_INDEX = 10;
    const SHOWTIME_COLUMN_INDEX = 11;
    const staticSnapshot = {
      city: DEFAULT_CITY,
      title: titleElement.textContent,
      subtitle: subtitleElement.textContent,
      updated: updatedElement.textContent,
      rowsHtml: tbody.innerHTML,
    };
    let cityCatalog = FALLBACK_CITIES;
    let cityLabels = Object.fromEntries(FALLBACK_CITIES.map((city) => [city.city, city.city_label]));
    let activeCity = DEFAULT_CITY;
    let sortState = { column: null, direction: "ascending" };
    let loadCityRequestId = 0;
    let hasApiRankingData = false;
    let isUnavailableRankingView = false;
    let pendingCity = null;
    let rankingPostSupported = null;
    let legacyRankingWithoutOrigin = false;
    let visibleCityOptions = [];
    let highlightedCityIndex = -1;
    let isCityListOpen = false;
    let originInput = null;
    let originApplyButton = null;
    let originRemoveButton = null;
    let onlyDistanceCheckbox = null;
    let onlyWithoutDistanceCheckbox = null;
    let sortDistanceCheckbox = null;
    let onlyWithAddressCheckbox = null;
    let onlyWithoutAddressCheckbox = null;
    let showAddressCheckbox = null;
    let includeProvinceCheckbox = null;
    let distanceOriginInfo = null;
    let storedUserOrigin = readStoredUserOrigin(activeCity);
    let onlyCinemasWithDistance = readStoredBoolean(ONLY_CINEMAS_WITH_DISTANCE_STORAGE_KEY, activeCity);
    let onlyCinemasWithoutDistance = readStoredBoolean(ONLY_CINEMAS_WITHOUT_DISTANCE_STORAGE_KEY, activeCity);
    let sortCinemasByDistance = readStoredBoolean(SORT_CINEMAS_BY_DISTANCE_STORAGE_KEY, activeCity);
    let onlyCinemasWithAddress = readStoredBoolean(ONLY_CINEMAS_WITH_ADDRESS_STORAGE_KEY, activeCity);
    let onlyCinemasWithoutAddress = readStoredBoolean(ONLY_CINEMAS_WITHOUT_ADDRESS_STORAGE_KEY, activeCity);
    let showCinemaAddresses = readStoredBoolean(SHOW_CINEMA_ADDRESSES_STORAGE_KEY);
    let includeProvince = readStoredBoolean(INCLUDE_PROVINCE_STORAGE_KEY, activeCity);
    let aggregateToggleContainer = null;
    let aggregateToggleButton = null;
    let aggregateToggleMessage = null;
    let hideAggregateOnlyRowsByDefault = false;
    let showAggregateRows = false;
    let lastOriginRequestKey = "";
    let lastOriginRequestAt = 0;
    let activeViewMode = readStoredViewMode();
    let allRowsExpanded = false;
    let fullMobileAllCollapsed = false;
    let expandAllEffectiveExpanded = false;
    let lastFloatingTheadTable = null;
    let lastFloatingTheadHtml = "";
    let lastMobileCardLayout = false;
    let mobileControlsPlaced = null;
    let mediaListenersBound = false;
    let isHandlingViewportTransition = false;
    let pendingGroupedAction = null;
    let lastGroupedPointerType = "";
    let lastGroupedPointerAt = 0;
    let lastVisibleFilmAnchor = null;
    const expandedCinemaKeys = new Set();
    const collapsedCinemaKeys = new Set();
    const expandedDetailsKeys = new Set();
    const collapsedDetailsKeys = new Set();
    const expandedPlotKeys = new Set();
    const collapsedPlotKeys = new Set();
    const expandedCastKeys = new Set();
    const collapsedCastKeys = new Set();
    const expandedShowtimeKeys = new Set();
    const collapsedShowtimeKeys = new Set();

    function hasEnhancedUi() {
      return Boolean(groupedTable && groupedTable.id === "classifica-grouped-table" && groupedTbody);
    }

    function matchesMediaQuery(query) {
      return Boolean(typeof window.matchMedia === "function" && window.matchMedia(query)?.matches);
    }

    function isMobileCardLayout() {
      return Boolean(hasEnhancedUi() && matchesMediaQuery(MOBILE_CARD_LAYOUT_QUERY));
    }

    function isStickyControlsDisabled() {
      return matchesMediaQuery(SHORT_VIEWPORT_QUERY);
    }

    function isGroupedViewActive() {
      return hasEnhancedUi() && (activeViewMode !== "full" || isMobileCardLayout());
    }

    function isMobileFullCardsActive() {
      return hasEnhancedUi() && activeViewMode === "full" && isMobileCardLayout();
    }

    function readStoredViewMode() {
      try {
        const stored = window.localStorage?.getItem(VIEW_MODE_STORAGE_KEY);
        if (VALID_VIEW_MODES.includes(stored)) {
          return stored;
        }
      } catch (error) {
        // Storage can be blocked; fall back to compact mode in memory.
      }
      return "compact";
    }

    function writeStoredViewMode(mode) {
      try {
        window.localStorage?.setItem(VIEW_MODE_STORAGE_KEY, mode);
      } catch (error) {
        // Storage can be blocked; mode remains active in memory.
      }
    }

    function clearSectionExpansionSets() {
      expandedCinemaKeys.clear();
      collapsedCinemaKeys.clear();
      expandedDetailsKeys.clear();
      collapsedDetailsKeys.clear();
      expandedPlotKeys.clear();
      collapsedPlotKeys.clear();
      expandedCastKeys.clear();
      collapsedCastKeys.clear();
      expandedShowtimeKeys.clear();
      collapsedShowtimeKeys.clear();
    }

    function resetRowExpansions() {
      allRowsExpanded = false;
      fullMobileAllCollapsed = false;
      expandAllEffectiveExpanded = false;
      lastVisibleFilmAnchor = null;
      clearSectionExpansionSets();
    }

    function isSectionExpanded(key, expandedSet, collapsedSet, defaultExpanded = allRowsExpanded) {
      return defaultExpanded ? !collapsedSet.has(key) : expandedSet.has(key);
    }

    function toggleSectionExpanded(key, expandedSet, collapsedSet, defaultExpanded = allRowsExpanded) {
      if (defaultExpanded) {
        if (collapsedSet.has(key)) {
          collapsedSet.delete(key);
        } else {
          collapsedSet.add(key);
        }
      } else if (expandedSet.has(key)) {
        expandedSet.delete(key);
      } else {
        expandedSet.add(key);
      }
    }

    // 2. Status and version helpers
    function setStatus(message, kind = "") {
      statusElement.textContent = message;
      statusElement.className = `api-status ${kind}`.trim();
    }

    function setApiVersion(message, kind = "") {
      if (!apiVersionElement) {
        return;
      }
      apiVersionElement.textContent = message;
      if (kind) {
        apiVersionElement.dataset.status = kind;
      } else {
        delete apiVersionElement.dataset.status;
      }
    }

    function normalizeStorageCity(city) {
      const text = String(city || DEFAULT_CITY).trim().toLocaleLowerCase("it-IT");
      return text || DEFAULT_CITY;
    }

    function cityScopedStorageKey(key, city) {
      return `${key}:${normalizeStorageCity(city)}`;
    }

    function distanceStateCity(city = pendingCity || activeCity || citySelect?.value || DEFAULT_CITY) {
      return normalizeStorageCity(city);
    }

    function readStoredUserOrigin(city = distanceStateCity()) {
      return pageUserOrigins.get(normalizeStorageCity(city)) || "";
    }

    function readStoredBoolean(key, city = null) {
      try {
        const storageKey = city ? cityScopedStorageKey(key, city) : key;
        return window.localStorage?.getItem(storageKey) === "1";
      } catch (error) {
        return false;
      }
    }

    function writeStoredBoolean(key, value, city = null) {
      try {
        const storageKey = city ? cityScopedStorageKey(key, city) : key;
        window.localStorage?.setItem(storageKey, value ? "1" : "0");
      } catch (error) {
        // localStorage may be blocked; the toggle still works for the current page.
      }
    }

    function writeStoredUserOrigin(value, city = distanceStateCity()) {
      const key = normalizeStorageCity(city);
      const text = String(value || "").trim();
      if (text) pageUserOrigins.set(key, text);
      else pageUserOrigins.delete(key);
    }

    function currentUserOrigin() {
      return String(storedUserOrigin || "").trim();
    }

    function enteredUserOrigin() {
      if (originInput) {
        return String(originInput.value || "").trim();
      }
      return currentUserOrigin();
    }

    function setDistanceOriginInfo(message, kind = "") {
      if (!distanceOriginInfo) {
        return;
      }
      distanceOriginInfo.textContent = message || "";
      distanceOriginInfo.className = `distance-origin-info ${kind}`.trim();
      if (message) {
        distanceOriginInfo.removeAttribute("hidden");
      } else {
        distanceOriginInfo.setAttribute("hidden", "hidden");
      }
    }

    function updateOriginButtons() {
      const hasEnteredOrigin = Boolean(enteredUserOrigin());
      const hasActiveOrigin = Boolean(currentUserOrigin());
      if (originApplyButton) {
        originApplyButton.disabled = !hasEnteredOrigin || pendingCity !== null;
      }
      if (originRemoveButton) {
        originRemoveButton.hidden = !hasActiveOrigin;
        originRemoveButton.disabled = pendingCity !== null;
      }
      if (onlyDistanceCheckbox) {
        onlyDistanceCheckbox.disabled = !hasActiveOrigin;
      }
      if (onlyWithoutDistanceCheckbox) {
        onlyWithoutDistanceCheckbox.disabled = !hasActiveOrigin;
      }
      if (sortDistanceCheckbox) {
        sortDistanceCheckbox.disabled = !hasActiveOrigin;
      }
    }

    function injectDistanceControlStyles() {
      if (typeof document.createElement !== "function" || !document.head) {
        return;
      }
      const existing = document.getElementById("distance-origin-styles");
      if (existing && existing.id === "distance-origin-styles") {
        return;
      }
      const style = document.createElement("style");
      style.id = "distance-origin-styles";
      style.textContent = `
        .distance-origin-input { width: min(340px, 100%); }
        .distance-toggle {
          min-height: 42px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: var(--muted);
          font-size: 13px;
          font-weight: 700;
          white-space: nowrap;
        }
        .distance-toggle input { width: 16px; height: 16px; }
        .distance-toggle:has(input:disabled) { opacity: 0.55; }
        .distance-origin-info {
          min-height: 22px;
          margin: -6px 0 14px;
          color: var(--muted);
          font-size: 13px;
        }
        .distance-origin-info.warn { color: #8a4b00; }
        .distance-origin-remove[hidden],
        .distance-origin-info[hidden] { display: none; }
      `;
      document.head.appendChild(style);
    }

    function ensureDistanceControls() {
      const existingInput = document.getElementById("distance-origin-input");
      if (existingInput && existingInput.id === "distance-origin-input") {
        originInput = existingInput;
        originApplyButton = document.getElementById("distance-origin-apply");
        originRemoveButton = document.getElementById("distance-origin-remove");
        onlyDistanceCheckbox = document.getElementById("distance-only-with-distance");
        onlyWithoutDistanceCheckbox = document.getElementById("distance-only-without-distance");
        sortDistanceCheckbox = document.getElementById("distance-sort-by-distance");
        onlyWithAddressCheckbox = document.getElementById("address-only-with-address");
        onlyWithoutAddressCheckbox = document.getElementById("address-only-without-address");
        showAddressCheckbox = document.getElementById("distance-show-addresses");
        includeProvinceCheckbox = document.getElementById("ranking-include-province");
        distanceOriginInfo = document.getElementById("distance-origin-info");
        return;
      }
      if (typeof document.createElement !== "function" || typeof document.querySelector !== "function") {
        return;
      }

      const toolbarTools = document.querySelector(".toolbar-tools");
      if (!toolbarTools) {
        return;
      }

      injectDistanceControlStyles();

      const label = document.createElement("label");
      label.className = "field-label";
      label.htmlFor = "distance-origin-input";
      label.textContent = "Indirizzo di partenza";

      originInput = document.createElement("input");
      originInput.className = "distance-origin-input search";
      originInput.id = "distance-origin-input";
      originInput.type = "search";
      originInput.placeholder = "Indirizzo di partenza";
      originInput.autocomplete = "off";
      originInput.title = "Indirizzo conservato solo fino alla chiusura o al ricaricamento della pagina";

      originApplyButton = document.createElement("button");
      originApplyButton.className = "showtime-reset distance-origin-apply";
      originApplyButton.id = "distance-origin-apply";
      originApplyButton.type = "button";
      originApplyButton.textContent = "Calcola distanze";

      originRemoveButton = document.createElement("button");
      originRemoveButton.className = "showtime-reset distance-origin-remove";
      originRemoveButton.id = "distance-origin-remove";
      originRemoveButton.type = "button";
      originRemoveButton.textContent = "Rimuovi";

      const onlyDistanceLabel = document.createElement("label");
      onlyDistanceLabel.className = "distance-toggle";
      onlyDistanceCheckbox = document.createElement("input");
      onlyDistanceCheckbox.id = "distance-only-with-distance";
      onlyDistanceCheckbox.type = "checkbox";
      onlyDistanceCheckbox.checked = onlyCinemasWithDistance;
      onlyDistanceLabel.append(onlyDistanceCheckbox, "Solo cinema con distanza");

      const onlyWithoutDistanceLabel = document.createElement("label");
      onlyWithoutDistanceLabel.className = "distance-toggle";
      onlyWithoutDistanceCheckbox = document.createElement("input");
      onlyWithoutDistanceCheckbox.id = "distance-only-without-distance";
      onlyWithoutDistanceCheckbox.type = "checkbox";
      onlyWithoutDistanceCheckbox.checked = onlyCinemasWithoutDistance;
      onlyWithoutDistanceLabel.append(onlyWithoutDistanceCheckbox, "Solo cinema senza distanza");

      const sortDistanceLabel = document.createElement("label");
      sortDistanceLabel.className = "distance-toggle";
      sortDistanceCheckbox = document.createElement("input");
      sortDistanceCheckbox.id = "distance-sort-by-distance";
      sortDistanceCheckbox.type = "checkbox";
      sortDistanceCheckbox.checked = sortCinemasByDistance;
      sortDistanceLabel.append(sortDistanceCheckbox, "Ordina cinema per distanza");

      const onlyWithAddressLabel = document.createElement("label");
      onlyWithAddressLabel.className = "distance-toggle";
      onlyWithAddressCheckbox = document.createElement("input");
      onlyWithAddressCheckbox.id = "address-only-with-address";
      onlyWithAddressCheckbox.type = "checkbox";
      onlyWithAddressCheckbox.checked = onlyCinemasWithAddress;
      onlyWithAddressLabel.append(onlyWithAddressCheckbox, "Solo cinema con indirizzo");

      const onlyWithoutAddressLabel = document.createElement("label");
      onlyWithoutAddressLabel.className = "distance-toggle";
      onlyWithoutAddressCheckbox = document.createElement("input");
      onlyWithoutAddressCheckbox.id = "address-only-without-address";
      onlyWithoutAddressCheckbox.type = "checkbox";
      onlyWithoutAddressCheckbox.checked = onlyCinemasWithoutAddress;
      onlyWithoutAddressLabel.append(onlyWithoutAddressCheckbox, "Solo cinema senza indirizzo");

      const showAddressLabel = document.createElement("label");
      showAddressLabel.className = "distance-toggle";
      showAddressCheckbox = document.createElement("input");
      showAddressCheckbox.id = "distance-show-addresses";
      showAddressCheckbox.type = "checkbox";
      showAddressCheckbox.checked = showCinemaAddresses;
      showAddressLabel.append(showAddressCheckbox, "Mostra indirizzi cinema");

      const includeProvinceLabel = document.createElement("label");
      includeProvinceLabel.className = "distance-toggle";
      includeProvinceCheckbox = document.createElement("input");
      includeProvinceCheckbox.id = "ranking-include-province";
      includeProvinceCheckbox.type = "checkbox";
      includeProvinceCheckbox.checked = includeProvince;
      includeProvinceLabel.append(includeProvinceCheckbox, "Includi cinema della provincia");
      enforceExclusiveDistanceState();
      syncDistanceControlValues();

      const insertBefore = searchInput && searchInput.parentNode === toolbarTools ? searchInput : null;
      for (const element of [
        label,
        originInput,
        originApplyButton,
        originRemoveButton,
        onlyDistanceLabel,
        onlyWithoutDistanceLabel,
        sortDistanceLabel,
        onlyWithAddressLabel,
        onlyWithoutAddressLabel,
        showAddressLabel,
        includeProvinceLabel,
      ]) {
        toolbarTools.insertBefore(element, insertBefore);
      }

      distanceOriginInfo = document.createElement("p");
      distanceOriginInfo.className = "distance-origin-info";
      distanceOriginInfo.id = "distance-origin-info";
      distanceOriginInfo.setAttribute("hidden", "hidden");
      statusElement.insertAdjacentElement?.("afterend", distanceOriginInfo);
    }

    function enforceExclusiveDistanceState(changedToggle = "") {
      if (changedToggle === "with" && onlyCinemasWithDistance) {
        onlyCinemasWithoutDistance = false;
      } else if (changedToggle === "without" && onlyCinemasWithoutDistance) {
        onlyCinemasWithDistance = false;
      } else if (onlyCinemasWithDistance && onlyCinemasWithoutDistance) {
        onlyCinemasWithoutDistance = false;
      }
    }

    function enforceExclusiveAddressState(changedToggle = "") {
      if (changedToggle === "address-with" && onlyCinemasWithAddress) {
        onlyCinemasWithoutAddress = false;
      } else if (changedToggle === "address-without" && onlyCinemasWithoutAddress) {
        onlyCinemasWithAddress = false;
      } else if (onlyCinemasWithAddress && onlyCinemasWithoutAddress) {
        onlyCinemasWithoutAddress = false;
      }
    }

    function syncDistanceControlValues() {
      if (originInput) {
        originInput.value = storedUserOrigin;
      }
      if (onlyDistanceCheckbox) {
        onlyDistanceCheckbox.checked = onlyCinemasWithDistance;
      }
      if (onlyWithoutDistanceCheckbox) {
        onlyWithoutDistanceCheckbox.checked = onlyCinemasWithoutDistance;
      }
      if (sortDistanceCheckbox) {
        sortDistanceCheckbox.checked = sortCinemasByDistance;
      }
      if (onlyWithAddressCheckbox) {
        onlyWithAddressCheckbox.checked = onlyCinemasWithAddress;
      }
      if (onlyWithoutAddressCheckbox) {
        onlyWithoutAddressCheckbox.checked = onlyCinemasWithoutAddress;
      }
      if (showAddressCheckbox) {
        showAddressCheckbox.checked = showCinemaAddresses;
      }
      if (includeProvinceCheckbox) {
        includeProvinceCheckbox.checked = includeProvince;
      }
      updateOriginButtons();
      syncAddressFilterAvailability();
    }

    function syncAddressFilterAvailability() {
      if (onlyWithAddressCheckbox) {
        onlyWithAddressCheckbox.disabled = isUnavailableRankingView;
      }
      if (onlyWithoutAddressCheckbox) {
        onlyWithoutAddressCheckbox.disabled = isUnavailableRankingView;
      }
    }

    function clearUnavailableRankingFilters(city) {
      const scopedCity = distanceStateCity(city);
      onlyCinemasWithDistance = false;
      onlyCinemasWithoutDistance = false;
      sortCinemasByDistance = false;
      onlyCinemasWithAddress = false;
      onlyCinemasWithoutAddress = false;
      writeStoredBoolean(ONLY_CINEMAS_WITH_DISTANCE_STORAGE_KEY, false, scopedCity);
      writeStoredBoolean(ONLY_CINEMAS_WITHOUT_DISTANCE_STORAGE_KEY, false, scopedCity);
      writeStoredBoolean(SORT_CINEMAS_BY_DISTANCE_STORAGE_KEY, false, scopedCity);
      writeStoredBoolean(ONLY_CINEMAS_WITH_ADDRESS_STORAGE_KEY, false, scopedCity);
      writeStoredBoolean(ONLY_CINEMAS_WITHOUT_ADDRESS_STORAGE_KEY, false, scopedCity);
      syncDistanceControlValues();
    }

    function loadDistanceStateForCity(city, { clearInfo = true } = {}) {
      const scopedCity = distanceStateCity(city);
      storedUserOrigin = readStoredUserOrigin(scopedCity);
      onlyCinemasWithDistance = readStoredBoolean(ONLY_CINEMAS_WITH_DISTANCE_STORAGE_KEY, scopedCity);
      onlyCinemasWithoutDistance = readStoredBoolean(ONLY_CINEMAS_WITHOUT_DISTANCE_STORAGE_KEY, scopedCity);
      sortCinemasByDistance = readStoredBoolean(SORT_CINEMAS_BY_DISTANCE_STORAGE_KEY, scopedCity);
      onlyCinemasWithAddress = readStoredBoolean(ONLY_CINEMAS_WITH_ADDRESS_STORAGE_KEY, scopedCity);
      onlyCinemasWithoutAddress = readStoredBoolean(ONLY_CINEMAS_WITHOUT_ADDRESS_STORAGE_KEY, scopedCity);
      includeProvince = readStoredBoolean(INCLUDE_PROVINCE_STORAGE_KEY, scopedCity);
      enforceExclusiveDistanceState();
      enforceExclusiveAddressState();
      syncDistanceControlValues();
      if (clearInfo) {
        setDistanceOriginInfo("");
      }
    }

    function persistUserOrigin(value, city = distanceStateCity()) {
      storedUserOrigin = String(value || "").trim();
      writeStoredUserOrigin(storedUserOrigin, city);
      updateOriginButtons();
      updateFilter();
    }

    function applyUserOrigin() {
      const origin = enteredUserOrigin();
      if (!origin) {
        removeUserOrigin();
        return;
      }
      if (pendingCity !== null) {
        return;
      }
      const city = distanceStateCity(citySelect.value || activeCity || DEFAULT_CITY);
      const requestKey = `${city}\n${origin}`;
      const now = Date.now();
      if (requestKey === lastOriginRequestKey && now - lastOriginRequestAt < ORIGIN_REQUEST_DEDUP_MS) {
        return;
      }
      lastOriginRequestKey = requestKey;
      lastOriginRequestAt = now;
      if (originInput) {
        originInput.value = origin;
      }
      persistUserOrigin(origin, city);
      loadCity(city);
    }

    function updateDistanceToggleState(changedToggle = "") {
      const city = distanceStateCity();
      onlyCinemasWithDistance = Boolean(onlyDistanceCheckbox?.checked);
      onlyCinemasWithoutDistance = Boolean(onlyWithoutDistanceCheckbox?.checked);
      sortCinemasByDistance = Boolean(sortDistanceCheckbox?.checked);
      onlyCinemasWithAddress = Boolean(onlyWithAddressCheckbox?.checked);
      onlyCinemasWithoutAddress = Boolean(onlyWithoutAddressCheckbox?.checked);
      showCinemaAddresses = Boolean(showAddressCheckbox?.checked);
      includeProvince = Boolean(includeProvinceCheckbox?.checked);
      enforceExclusiveDistanceState(changedToggle);
      enforceExclusiveAddressState(changedToggle);
      syncDistanceControlValues();
      writeStoredBoolean(ONLY_CINEMAS_WITH_DISTANCE_STORAGE_KEY, onlyCinemasWithDistance, city);
      writeStoredBoolean(ONLY_CINEMAS_WITHOUT_DISTANCE_STORAGE_KEY, onlyCinemasWithoutDistance, city);
      writeStoredBoolean(SORT_CINEMAS_BY_DISTANCE_STORAGE_KEY, sortCinemasByDistance, city);
      writeStoredBoolean(ONLY_CINEMAS_WITH_ADDRESS_STORAGE_KEY, onlyCinemasWithAddress, city);
      writeStoredBoolean(ONLY_CINEMAS_WITHOUT_ADDRESS_STORAGE_KEY, onlyCinemasWithoutAddress, city);
      writeStoredBoolean(SHOW_CINEMA_ADDRESSES_STORAGE_KEY, showCinemaAddresses);
      writeStoredBoolean(INCLUDE_PROVINCE_STORAGE_KEY, includeProvince, city);
      if (needsApiRankingDataForAddressOptions() && !hasApiRankingData) {
        loadCity(activeCity || DEFAULT_CITY);
      } else if (changedToggle === "scope") {
        loadCity(activeCity || DEFAULT_CITY);
      } else {
        updateFilter();
      }
    }

    function removeUserOrigin() {
      const city = distanceStateCity(activeCity || citySelect.value || DEFAULT_CITY);
      if (originInput) {
        originInput.value = "";
      }
      persistUserOrigin("", city);
      setDistanceOriginInfo("");
      loadCity(city);
    }

    function rankingApiUrl(city) {
      const params = [`city=${encodeURIComponent(city || DEFAULT_CITY)}`];
      if (readStoredBoolean(INCLUDE_PROVINCE_STORAGE_KEY, city)) {
        params.push("scope=province");
      }
      if (needsApiRankingDataForAddressOptions()) {
        params.push("address_mode=auto");
      }
      return `${API_BASE_URL}/api/ranking?${params.join("&")}`;
    }

    function legacyRankingRequest(city) {
      return fetch(rankingApiUrl(city), {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
    }

    async function rankingApiRequest(city) {
      if (rankingPostSupported === false) {
        return { response: await legacyRankingRequest(city), legacyFallback: true };
      }

      let response;
      try {
        response = await fetch(rankingApiUrl(city), {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify({ origin: currentUserOrigin() || null }),
          cache: "no-store",
        });
      } catch (postError) {
        try {
          const legacyResponse = await legacyRankingRequest(city);
          if (legacyResponse.ok) {
            rankingPostSupported = false;
          }
          return { response: legacyResponse, legacyFallback: true };
        } catch (legacyError) {
          throw postError;
        }
      }

      // Only method incompatibility (405/501) triggers legacy GET; 404 can be an application error.
      if (![405, 501].includes(response.status)) {
        rankingPostSupported = true;
        return { response, legacyFallback: false };
      }

      if ([405, 501].includes(response.status)) {
        rankingPostSupported = false;
      }
      const legacyResponse = await legacyRankingRequest(city);
      if (legacyResponse.ok) {
        rankingPostSupported = false;
      }
      return { response: legacyResponse, legacyFallback: true };
    }

    function geocodingOriginErrorMessage(errorDetail) {
      const code = String(errorDetail?.error_code || errorDetail?.code || "").toLowerCase();
      const field = String(errorDetail?.field || "").toLowerCase();
      const message = String(errorDetail?.message || errorDetail?.detail || "").toLowerCase();
      if (field === "origin" || code.includes("origin") || message.includes("origin")) {
        return "Indirizzo di partenza non trovato.";
      }
      return "";
    }

    function updateDistanceOriginInfo(payload, city = activeCity) {
      const payloadCity = normalizeStorageCity(payload?.city || city);
      if (payloadCity !== normalizeStorageCity(city)) {
        setDistanceOriginInfo("");
        return;
      }
      const origin = currentUserOrigin();
      if (!origin) {
        setDistanceOriginInfo("");
        return;
      }
      if (legacyRankingWithoutOrigin) {
        setDistanceOriginInfo(LEGACY_DISTANCE_UNAVAILABLE_MESSAGE, "warn");
        setStatus(LEGACY_DISTANCE_UNAVAILABLE_MESSAGE, "warn");
        return;
      }
      const metadata = payload?.metadata || {};
      const status = String(
        metadata.distance_origin_geocoding_status ||
          (metadata.distance_origin_geocoded === false ? "not_found" : "ok")
      );
      if (status === "rate_limited") {
        const message = "Geocoding temporaneamente non disponibile. Riprova tra qualche minuto.";
        setDistanceOriginInfo(message, "warn");
        setStatus(message, "warn");
        return;
      }
      if (status === "not_found") {
        const message = "Indirizzo di partenza non trovato.";
        setDistanceOriginInfo(message, "warn");
        setStatus(message, "warn");
        return;
      }
      if (status === "timeout" || status === "request_failed") {
        const message = "Geocoding temporaneamente non disponibile. Riprova tra qualche minuto.";
        setDistanceOriginInfo(message, "warn");
        setStatus(message, "warn");
        return;
      }
      if (status === "out_of_bounds") {
        const message = "Indirizzo di partenza fuori dall'area supportata.";
        setDistanceOriginInfo(message, "warn");
        setStatus(message, "warn");
        return;
      }
      setDistanceOriginInfo(`Distanze in linea d\u2019aria da: ${origin}`);
    }

    async function loadApiVersion() {
      if (!API_BASE_URL) {
        setApiVersion("non configurata", "warn");
        return;
      }
      try {
        const response = await fetch(`${API_BASE_URL}/api/version`, {
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          throw new Error(`API response ${response.status}`);
        }
        const payload = await response.json();
        const version = String(payload?.version || "").trim();
        if (!version) {
          throw new Error("Invalid API version");
        }
        setApiVersion(version, "ok");
      } catch (error) {
        setApiVersion("non raggiungibile", "warn");
      }
    }

    // 3. City catalog and combobox helpers
    function normalizeCityItem(item) {
      const city = String(item?.city || "").trim().toLocaleLowerCase("it-IT");
      const cityLabel = String(item?.city_label || "").trim();
      if (!city || !cityLabel) {
        return null;
      }
      const normalized = {
        city,
        city_label: cityLabel,
      };
      const region = String(item?.region || "").trim();
      const province = String(item?.province || "").trim();
      if (region) normalized.region = region;
      if (province && province !== cityLabel) normalized.province = province;
      return normalized;
    }

    function cityOptionLabel(city) {
      if (city.region) {
        return `${city.city_label} (${city.region})`;
      }
      if (city.province) {
        return `${city.city_label} (${city.province})`;
      }
      return city.city_label;
    }

    function cityMatchesQuery(city, normalizedQuery) {
      if (!normalizedQuery) {
        return true;
      }
      return [city.city, city.city_label, city.region, city.province]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("it-IT")
        .includes(normalizedQuery);
    }

    function refreshCityLabels() {
      cityLabels = Object.fromEntries(cityCatalog.map((city) => [city.city, city.city_label]));
    }

    function renderCityOptions(query = "") {
      renderCityResults(query);
    }

    function openCityResults() {
      isCityListOpen = true;
      cityFilter.setAttribute("aria-expanded", "true");
      comboboxResultsContainer.setAttribute("aria-hidden", "false");
      highlightedCityIndex = -1;
    }

    function closeCityResults() {
      isCityListOpen = false;
      cityFilter.setAttribute("aria-expanded", "false");
      comboboxResultsContainer.setAttribute("aria-hidden", "true");
      highlightedCityIndex = -1;
      cityFilter.removeAttribute("aria-activedescendant");
    }

    function highlightCityResult(index) {
      highlightedCityIndex = index;
      const resultItems = comboboxResultsContainer.querySelectorAll("[role='option']");
      resultItems.forEach((item, i) => {
        item.setAttribute("aria-selected", i === index ? "true" : "false");
      });
      if (index >= 0 && index < resultItems.length) {
        resultItems[index].scrollIntoView({ block: "nearest" });
        cityFilter.setAttribute("aria-activedescendant", resultItems[index].id);
      } else {
        cityFilter.removeAttribute("aria-activedescendant");
      }
    }

    function selectCity(city) {
      if (!city) return;
      citySelect.value = city.city;
      cityFilter.value = city.city_label;
      closeCityResults();
      if (city.city !== activeCity && city.city !== pendingCity) {
        loadCity(city.city);
      }
    }

    function renderCityResults(query = "") {
      const normalizedQuery = query.trim().toLocaleLowerCase("it-IT");
      const matchingCities = cityCatalog.filter((city) => cityMatchesQuery(city, normalizedQuery));
      visibleCityOptions = matchingCities;
      highlightedCityIndex = -1;
      if (!matchingCities.length) {
        comboboxResultsContainer.innerHTML = '<div role="option" class="city-result" style="cursor: default; pointer-events: none;">Nessuna citt\u00e0 trovata</div>';
        if (isCityListOpen) openCityResults();
        return;
      }
      comboboxResultsContainer.innerHTML = matchingCities
        .map((city, index) => `<div id="city-result-${index}" role="option" class="city-result" data-city="${escapeHtml(city.city)}" aria-selected="false">${escapeHtml(cityOptionLabel(city))}</div>`)
        .join("");
      const resultItems = comboboxResultsContainer.querySelectorAll("[role='option'][data-city]");
      resultItems.forEach((item) => {
        item.addEventListener("click", () => {
          const cityValue = item.getAttribute("data-city");
          const selectedCity = cityCatalog.find((c) => c.city === cityValue);
          if (selectedCity) selectCity(selectedCity);
        });
        item.addEventListener("mouseenter", () => {
          const index = Array.from(resultItems).indexOf(item);
          highlightCityResult(index);
        });
      });
      if (isCityListOpen) openCityResults();
    }

    function selectBestFilteredCity() {
      const query = cityFilter.value.trim().toLocaleLowerCase("it-IT");
      if (!query || !visibleCityOptions.length) {
        return;
      }
      let chosen = visibleCityOptions.find((city) =>
        city.city.toLocaleLowerCase("it-IT") === query ||
        city.city_label.toLocaleLowerCase("it-IT") === query
      );
      if (!chosen) {
        chosen = visibleCityOptions[0];
      }
      if (chosen) {
        selectCity(chosen);
      }
    }

    function useCityCatalog(cities) {
      const normalizedCities = cities.map(normalizeCityItem).filter(Boolean);
      if (!normalizedCities.some((city) => city.city === DEFAULT_CITY)) {
        normalizedCities.unshift(FALLBACK_CITIES[0]);
      }
      cityCatalog = normalizedCities.length ? normalizedCities : FALLBACK_CITIES;
      refreshCityLabels();
      renderCityOptions(cityFilter?.value || "");
    }

    async function loadCityCatalog() {
      if (!API_BASE_URL) {
        useCityCatalog(FALLBACK_CITIES);
        return;
      }
      try {
        const response = await fetch(`${API_BASE_URL}/api/cities`, {
          headers: { Accept: "application/json" },
        });
        if (!response.ok) {
          throw new Error(`API response ${response.status}`);
        }
        const payload = await response.json();
        if (!Array.isArray(payload.cities)) {
          throw new Error("Invalid city catalog");
        }
        useCityCatalog(payload.cities);
      } catch (error) {
        useCityCatalog(FALLBACK_CITIES);
        setStatus("Catalogo citta non raggiungibile. Uso Roma, Milano e Napoli.", "warn");
      }
    }

    // 4. Showtime filtering helpers
    function parseHourSelect(value) {
      const match = String(value || "").match(/^([01]?\d|2[0-3])(?::00)?$/);
      if (!match) {
        return null;
      }
      return Number(match[1]) * 60;
    }

    function currentShowtimeRange() {
      const start = parseHourSelect(showtimeStart?.value);
      const end = parseHourSelect(showtimeEnd?.value);
      return {
        start,
        end,
        active: start !== null || end !== null,
      };
    }

    function showtimeInRange(minutes, range) {
      if (!range.active) return true;
      if (range.start !== null && range.end !== null) {
        if (range.start <= range.end) {
          return minutes >= range.start && minutes <= range.end;
        }
        return minutes >= range.start || minutes <= range.end;
      }
      if (range.start !== null) return minutes >= range.start;
      if (range.end !== null) return minutes <= range.end;
      return true;
    }

    function filteredShowtimeText(value, range) {
      if (!value || value === "N.D.") {
        return "";
      }
      const timePattern = /\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/g;
      const lines = String(value).split(/\n+/).map((line) => line.trim()).filter(Boolean);
      const filteredLines = lines.map((line) => {
        const parts = line.split("|").map((part) => part.trim()).filter(Boolean);
        const filteredParts = parts.map((part) => {
          const isVo = /^VO:\s*/i.test(part);
          const matchingTimes = Array.from(part.matchAll(timePattern))
            .filter((match) => showtimeInRange(Number(match[1]) * 60 + Number(match[2]), range))
            .map((match) => match[0]);
          if (!matchingTimes.length) {
            return "";
          }
          return `${isVo ? "VO: " : ""}${matchingTimes.join(", ")}`;
        }).filter(Boolean);
        return filteredParts.join(" | ");
      }).filter(Boolean);
      return filteredLines.join("\n");
    }

    function distanceKmValue(value) {
      if (value === null || value === undefined || value === "") {
        return null;
      }
      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    }

    function groupDistanceKm(group) {
      return distanceKmValue(group?.cinemaDistanceKm ?? group?.distanceKm);
    }

    function groupHasDistance(group) {
      return groupDistanceKm(group) !== null;
    }

    function groupHasNoDistance(group) {
      return !groupHasDistance(group);
    }

    function groupHasAddress(group) {
      const address = String(group?.cinemaAddress ?? group?.address ?? "").trim();
      return Boolean(address && address.toUpperCase() !== "N.D.");
    }

    function groupHasNoAddress(group) {
      return !groupHasAddress(group);
    }

    function distanceOptionsActive() {
      return Boolean(currentUserOrigin()) && !legacyRankingWithoutOrigin;
    }

    function currentCinemaGroupOptions() {
      const active = distanceOptionsActive();
      return {
        onlyWithDistance: active && onlyCinemasWithDistance,
        onlyWithoutDistance: active && onlyCinemasWithoutDistance,
        sortByDistance: active && sortCinemasByDistance,
        showAddresses: showCinemaAddresses,
        onlyWithAddress: onlyCinemasWithAddress,
        onlyWithoutAddress: onlyCinemasWithoutAddress,
      };
    }

    function currentDistanceOptions() {
      return currentCinemaGroupOptions();
    }

    function needsApiRankingDataForAddressOptions() {
      return showCinemaAddresses || onlyCinemasWithAddress || onlyCinemasWithoutAddress;
    }

    function applyCinemaGroupOptions(groups) {
      const options = currentCinemaGroupOptions();
      let nextGroups = [...groups];
      if (options.onlyWithDistance) {
        nextGroups = nextGroups.filter(groupHasDistance);
      }
      if (options.onlyWithoutDistance) {
        nextGroups = nextGroups.filter(groupHasNoDistance);
      }
      if (options.onlyWithAddress) {
        nextGroups = nextGroups.filter(groupHasAddress);
      }
      if (options.onlyWithoutAddress) {
        nextGroups = nextGroups.filter(groupHasNoAddress);
      }
      if (options.sortByDistance) {
        nextGroups = nextGroups
          .map((group, index) => ({ group, index, distanceKm: groupDistanceKm(group) }))
          .sort((left, right) => {
            const leftHasDistance = left.distanceKm !== null;
            const rightHasDistance = right.distanceKm !== null;
            if (leftHasDistance && rightHasDistance && left.distanceKm !== right.distanceKm) {
              return left.distanceKm - right.distanceKm;
            }
            if (leftHasDistance !== rightHasDistance) {
              return leftHasDistance ? -1 : 1;
            }
            return left.index - right.index;
          })
          .map((item) => item.group);
      }
      return nextGroups;
    }

    function applyDistanceGroupOptions(groups) {
      return applyCinemaGroupOptions(groups);
    }

    function parseShowtimeGroups(row) {
      try {
        const groups = JSON.parse(row.dataset.showtimeGroups || "[]");
        if (!Array.isArray(groups)) {
          return [];
        }
        return groups
          .map((group) => ({
            cinemaName: String(group?.cinemaName || group?.cinema || "").trim(),
            cinemaAddress: String(group?.cinemaAddress || group?.address || "").trim(),
            cinemaDistance: String(group?.cinemaDistance || group?.distanceLabel || "").trim(),
            cinemaDistanceKm: groupDistanceKm(group),
            isAggregate: Boolean(group?.isAggregate ?? group?.is_aggregate),
            addressResolutionStatus: String(group?.addressResolutionStatus || group?.address_resolution_status || "").trim(),
            showtimes: String(group?.showtimes || "").trim(),
          }))
          .filter((group) => group.cinemaName || group.showtimes);
      } catch (error) {
        return [];
      }
    }

    function cinemaDisplayText(group) {
      const lines = [optionalText(group?.cinemaName ?? group?.cinema)].filter(Boolean);
      if (showCinemaAddresses) {
        const address = optionalText(group?.cinemaAddress ?? group?.address);
        if (address) {
          lines.push(address);
        } else if (group?.isAggregate || group?.addressResolutionStatus === "aggregate_area") {
          lines.push("Area aggregata MYmovies, cinema non specificato");
        }
      }
      const distance = optionalText(group?.cinemaDistance ?? group?.distanceLabel);
      if (distance) {
        lines.push(distance);
      }
      return lines.join("\n");
    }

    function showtimeGroupText(group, field) {
      if (field === "cinema") {
        return cinemaDisplayText(group) || "N.D.";
      }
      return group[field] || "N.D.";
    }

    function showtimeGroupsHtml(groups, field) {
      if (!groups.length) {
        return "N.D.";
      }
      return '<div class="showtime-groups">'
        + groups.map((group, index) => (
          `<div class="showtime-group" data-showtime-index="${index}">${escapeHtml(showtimeGroupText(group, field)).replace(/\n/g, "<br>")}</div>`
        )).join("\n")
        + "</div>";
    }

    function showtimeCellHtml(groups, field, sortValue) {
      return `<td data-sort-value="${escapeHtml(sortValue)}">${showtimeGroupsHtml(groups, field)}</td>`;
    }

    function showtimeGroupElements(cell) {
      if (!cell || typeof cell.querySelectorAll !== "function") {
        return [];
      }
      return Array.from(cell.querySelectorAll(".showtime-group"));
    }

    function elementHeight(element) {
      if (element && typeof element.getBoundingClientRect === "function") {
        return element.getBoundingClientRect().height;
      }
      return Number(element?.offsetHeight) || 0;
    }

    function syncShowtimeGroupHeights(row) {
      const cinemaGroups = showtimeGroupElements(row.cells[CINEMA_COLUMN_INDEX]);
      const showtimeGroups = showtimeGroupElements(row.cells[SHOWTIME_COLUMN_INDEX]);
      for (const group of [...cinemaGroups, ...showtimeGroups]) {
        if (group.style) {
          group.style.minHeight = "";
        }
      }
      const groupCount = Math.min(cinemaGroups.length, showtimeGroups.length);
      for (let index = 0; index < groupCount; index += 1) {
        const height = Math.max(elementHeight(cinemaGroups[index]), elementHeight(showtimeGroups[index]));
        if (height > 0 && cinemaGroups[index].style && showtimeGroups[index].style) {
          cinemaGroups[index].style.minHeight = `${height}px`;
          showtimeGroups[index].style.minHeight = `${height}px`;
        }
      }
    }

    function syncVisibleShowtimeGroupHeights() {
      if (isGroupedViewActive()) {
        return;
      }
      for (const row of allRows()) {
        if (!row.hidden) {
          syncShowtimeGroupHeights(row);
        }
      }
    }

    function renderShowtimeGroups(row, groups) {
      const cinemaCell = row.cells[CINEMA_COLUMN_INDEX];
      const showtimeCell = row.cells[SHOWTIME_COLUMN_INDEX];
      if (!cinemaCell || !showtimeCell) {
        return true;
      }
      cinemaCell.innerHTML = showtimeGroupsHtml(groups, "cinema");
      showtimeCell.innerHTML = showtimeGroupsHtml(groups, "showtimes");
      return groups.length > 0;
    }

    function updateShowtimeCells(row, range) {
      const groups = applyCinemaGroupOptions(parseShowtimeGroups(row));
      const groupOptions = currentCinemaGroupOptions();
      if (!range.active) {
        row._cfrActiveGroups = groups;
        renderShowtimeGroups(row, groups);
        return !(
          groupOptions.onlyWithDistance ||
          groupOptions.onlyWithoutDistance ||
          groupOptions.onlyWithAddress ||
          groupOptions.onlyWithoutAddress
        ) || groups.length > 0;
      }
      const filteredGroups = filteredShowtimeGroups(groups, range);
      row._cfrActiveGroups = filteredGroups;
      renderShowtimeGroups(row, filteredGroups);
      return filteredGroups.length > 0;
    }

    function filteredShowtimeGroups(groups, range) {
      return groups
        .map((group) => ({
          cinemaName: group.cinemaName,
          cinemaAddress: group.cinemaAddress,
          cinemaDistance: group.cinemaDistance,
          cinemaDistanceKm: group.cinemaDistanceKm,
          isAggregate: group.isAggregate,
          addressResolutionStatus: group.addressResolutionStatus,
          showtimes: filteredShowtimeText(group.showtimes, range),
        }))
        .filter((group) => group.showtimes);
    }

    function matchesShowtimeFilter(row, range) {
      return updateShowtimeCells(row, range);
    }

    // 5. Table filtering and sorting helpers
    function allRows() {
      return Array.from(tbody.rows);
    }

    function rowCountText(visible) {
      return `${visible} di ${tbody.rows.length} film`;
    }

    function updateCounter(visible) {
      counter.textContent = rowCountText(visible);
    }

    function rowMatchesText(row, query) {
      if (!query) {
        return true;
      }
      return row.textContent.toLocaleLowerCase("it-IT").includes(query);
    }

    function updateFilter() {
      const query = searchInput.value.trim().toLocaleLowerCase("it-IT");
      const showtimeRange = currentShowtimeRange();
      let visible = 0;
      for (const row of allRows()) {
        const matchesShowtime = matchesShowtimeFilter(row, showtimeRange);
        const matchesText = rowMatchesText(row, query);
        const matchesAggregateVisibility = !hideAggregateOnlyRowsByDefault || !isAggregateOnlyRow(row) || showAggregateRows;
        const matches = matchesText && matchesShowtime && matchesAggregateVisibility;
        row.hidden = !matches;
        if (matches) visible += 1;
      }
      updateCounter(visible);
      if (hasEnhancedUi()) {
        renderEnhancedView(visible, query);
      } else {
        syncVisibleShowtimeGroupHeights();
      }
    }

    // 5b. Desktop view modes, grouped rendering, expandable rows, and sticky sync
    function adviceBadgeClass(consigliato) {
      const norm = String(consigliato || "").trim().toUpperCase();
      if (norm === "ASSOLUTAMENTE SI") return "advice-badge--asi";
      if (norm === "SI") return "advice-badge--si";
      if (norm === "NI") return "advice-badge--ni";
      if (norm === "NO" || norm === "ASSOLUTAMENTE NO") return "advice-badge--no";
      return "advice-badge--nd";
    }

    function splitShowtimesText(showtimesText) {
      const text = String(showtimesText || "").trim();
      if (!text || text === "N.D.") {
        return { normal: [], vo: [] };
      }
      const normal = [];
      const vo = [];
      const lines = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
      for (const line of lines) {
        const parts = line.split("|").map((part) => part.trim()).filter(Boolean);
        for (const part of parts) {
          const isVo = /^VO:\s*/i.test(part);
          const clean = part.replace(/^VO:\s*/i, "");
          const tokens = clean.split(/\s*,\s*/).map((token) => token.trim()).filter(Boolean);
          for (const token of tokens) {
            if (isVo) {
              if (!vo.includes(token)) vo.push(token);
            } else if (!normal.includes(token)) {
              normal.push(token);
            }
          }
        }
      }
      return { normal, vo };
    }

    function rowKeyFor(row, fallbackIndex) {
      if (row.dataset?.rowKey) {
        return row.dataset.rowKey;
      }
      const title = (row.cells?.[0]?.textContent || "").trim();
      const year = (row.cells?.[5]?.textContent || "").trim();
      const key = `${title}::${year}::${fallbackIndex}`;
      if (row.dataset) {
        row.dataset.rowKey = key;
      }
      return key;
    }

    function cellPlainText(row, index) {
      const cell = row.cells?.[index];
      if (!cell) return "N.D.";
      const text = String(cell.textContent || "").trim();
      return text || "N.D.";
    }

    function sortDirectionForColumn(columnIndex) {
      if (sortState.column === columnIndex) {
        return sortState.direction;
      }
      return "none";
    }

    function renderGroupedHeaderHtml() {
      const defs = GROUPED_COLUMNS[activeViewMode] || GROUPED_COLUMNS.compact;
      const cells = defs.map((def) => {
        const primaryCol = CANONICAL_COLUMNS[def.primary];
        const primaryDir = sortDirectionForColumn(primaryCol.index);
        const activeSub = def.subSorts.find((idx) => sortState.column === idx);
        const thAriaSort = primaryDir !== "none" ? primaryDir : activeSub !== undefined ? sortState.direction : "none";
        const centerCls = def.align === "center" ? "th-center" : "";
        const subButtons = def.subSorts
          .map((subIdx) => {
            const subCol = CANONICAL_COLUMNS[subIdx];
            const subDir = sortDirectionForColumn(subIdx);
            const subPressed = subDir !== "none" ? "true" : "false";
            return (
              `<button class="sub-sort-btn" type="button" data-column="${subCol.index}" data-sort-type="${subCol.sortType}" data-sort-dir="${subDir}" aria-pressed="${subPressed}" title="Ordina per ${escapeHtml(subCol.label)}">` +
              `<span>${escapeHtml(subCol.shortLabel)}</span>` +
              `<span class="sort-indicator" aria-hidden="true"></span>` +
              `</button>`
            );
          })
          .join("");
        const subRow = subButtons ? `<div class="sub-sorts">${subButtons}</div>` : "";
        return (
          `<th class="${centerCls}" scope="col" aria-sort="${thAriaSort}">` +
          `<div class="th-inner">` +
          `<button class="sort-button" type="button" data-column="${primaryCol.index}" data-sort-type="${primaryCol.sortType}" data-sort-dir="${primaryDir}" aria-pressed="${primaryDir !== "none" ? "true" : "false"}" title="Ordina per ${escapeHtml(primaryCol.label)}">` +
          `<span class="sort-label">${escapeHtml(def.label)}</span>` +
          `<span class="sort-indicator" aria-hidden="true"></span>` +
          `</button>` +
          subRow +
          `</div>` +
          `</th>`
        );
      });
      return `<tr>${cells.join("")}</tr>`;
    }

    function renderGroupedShowtimeChips(rowKey, filmTitle, group, allowFold, stats = null) {
      const { normal, vo } = splitShowtimesText(group.showtimes);
      if (!normal.length && !vo.length) {
        return `<div class="showtime-chips"><span class="time-chip time-chip--nd">Orari N.D.</span></div>`;
      }
      const cinemaName = group.cinemaName || "";
      const key = `${rowKey}::${cinemaName}`;
      const hasNormalOverflow = allowFold && normal.length > COMPACT_SHOWTIME_LIMIT;
      const hasVoOverflow = allowFold && vo.length > COMPACT_VO_LIMIT;
      const isExpanded = isSectionExpanded(key, expandedShowtimeKeys, collapsedShowtimeKeys);
      if (stats && (hasNormalOverflow || hasVoOverflow)) {
        stats.expandableCount += 1;
        if (isExpanded) stats.expandedCount += 1;
      }
      const commonAttrs =
        `data-action="toggle-showtimes" data-row-key="${escapeHtml(rowKey)}" ` +
        `data-film-title="${escapeHtml(filmTitle)}" data-cinema-name="${escapeHtml(cinemaName)}"`;
      const parts = [];
      if (normal.length) {
        const limit = allowFold && !isExpanded ? COMPACT_SHOWTIME_LIMIT : normal.length;
        for (const timeStr of normal.slice(0, limit)) {
          parts.push(`<span class="time-chip">${escapeHtml(timeStr)}</span>`);
        }
        if (hasNormalOverflow) {
          const remaining = normal.length - COMPACT_SHOWTIME_LIMIT;
          parts.push(
            isExpanded
              ? `<button class="time-more-btn" type="button" ${commonAttrs} data-showtime-scope="normal" data-key="${escapeHtml(key)}" aria-expanded="true">Meno orari</button>`
              : `<button class="time-more-btn" type="button" ${commonAttrs} data-showtime-scope="normal" data-key="${escapeHtml(key)}" aria-expanded="false">+${remaining} orari</button>`
          );
        }
      }
      if (vo.length) {
        const voLimit = allowFold && !isExpanded ? COMPACT_VO_LIMIT : vo.length;
        const voChips = vo.slice(0, voLimit).map((timeStr) => `<span class="time-chip time-chip--vo">${escapeHtml(timeStr)}</span>`).join("");
        let voToggle = "";
        if (hasVoOverflow && !isExpanded) {
          voToggle = `<button class="time-more-btn" type="button" ${commonAttrs} data-showtime-scope="vo" data-key="${escapeHtml(key)}" aria-expanded="false">+${vo.length - COMPACT_VO_LIMIT} VO</button>`;
        } else if (hasVoOverflow && isExpanded && !hasNormalOverflow) {
          voToggle = `<button class="time-more-btn" type="button" ${commonAttrs} data-showtime-scope="vo" data-key="${escapeHtml(key)}" aria-expanded="true">Meno orari</button>`;
        }
        parts.push(
          `<span class="time-chip--vo-group" title="Versione originale">` +
          `<span class="vo-badge">VO</span>${voChips}${voToggle}` +
          `</span>`
        );
      }
      return `<div class="showtime-chips">${parts.join("")}</div>`;
    }

    function prioritizeQueryMatchingGroups(groups, queryLower) {
      if (!queryLower || !groups.length) {
        return groups.map((group) => ({ ...group, queryMatched: false }));
      }
      const matched = [];
      const rest = [];
      for (const group of groups) {
        const hay = `${group.cinemaName || ""} ${group.cinemaAddress || ""} ${group.cinemaDistance || ""} ${group.showtimes || ""}`.toLocaleLowerCase("it-IT");
        if (hay.includes(queryLower)) {
          matched.push({ ...group, queryMatched: true });
        } else {
          rest.push({ ...group, queryMatched: false });
        }
      }
      if (matched.length > 0 && matched.length < groups.length) {
        return [...matched, ...rest];
      }
      return groups.map((group) => ({ ...group, queryMatched: matched.length > 0 }));
    }

    function renderGroupedCinemaCell(rowKey, filmTitle, groups, queryLower, stats = null) {
      if (!groups.length) {
        return `<span class="meta">N.D.</span>`;
      }
      const ordered = prioritizeQueryMatchingGroups(groups, queryLower);
      const isMobileFull = isMobileFullCardsActive();
      const initialLimit = activeViewMode === "compact" ? COMPACT_CINEMA_LIMIT : STANDARD_CINEMA_LIMIT;
      const defaultCinemaExpanded = isMobileFull ? !fullMobileAllCollapsed : allRowsExpanded;
      const isExpanded = isSectionExpanded(rowKey, expandedCinemaKeys, collapsedCinemaKeys, defaultCinemaExpanded);
      const hasMore = ordered.length > initialLimit;
      if (stats && hasMore) {
        stats.expandableCount += 1;
        if (isExpanded) stats.expandedCount += 1;
      }
      const visibleGroups = hasMore && !isExpanded ? ordered.slice(0, initialLimit) : ordered;
      const allowShowtimeFold = activeViewMode === "compact";

      const itemsHtml = visibleGroups
        .map((group) => {
          const matchCls = group.queryMatched ? " cinema-item--match" : "";
          const distanceHtml = group.cinemaDistance
            ? `<span class="distance-pill" title="Distanza in linea d\u2019aria">${escapeHtml(group.cinemaDistance)}</span>`
            : "";
          let addressHtml = "";
          if (showCinemaAddresses) {
            if (group.cinemaAddress) {
              addressHtml = `<div class="cinema-address">${escapeHtml(group.cinemaAddress)}</div>`;
            } else if (group.isAggregate || group.addressResolutionStatus === "aggregate_area") {
              addressHtml = `<div class="cinema-address">Area aggregata MYmovies, cinema non specificato</div>`;
            }
          }
          return (
            `<div class="cinema-item${matchCls}">` +
            `<div class="cinema-item-head">` +
            `<span class="cinema-name">${escapeHtml(group.cinemaName || "N.D.")}</span>` +
            distanceHtml +
            `</div>` +
            addressHtml +
            renderGroupedShowtimeChips(rowKey, filmTitle, group, allowShowtimeFold, stats) +
            `</div>`
          );
        })
        .join("");

      let toggleTopHtml = "";
      let toggleBottomHtml = "";
      if (hasMore) {
        const hiddenGroups = ordered.slice(initialLimit);
        const remaining = hiddenGroups.length;
        const hiddenVoCount = hiddenGroups.filter((group) => splitShowtimesText(group.showtimes).vo.length > 0).length;
        const voHint = !isExpanded && hiddenVoCount > 0
          ? ` <span class="cinema-expand-vo-hint">(${hiddenVoCount} in VO)</span>`
          : "";
        const label = isExpanded
          ? `Mostra meno cinema (${initialLimit} di ${ordered.length})`
          : `+ altri ${remaining} cinema${voHint}`;
        const hasDualToggles = isExpanded && ordered.length >= DUAL_CINEMA_TOGGLE_THRESHOLD;
        const makeCinemaToggle = (position) =>
          `<button class="cinema-expand-btn" type="button" data-action="toggle-cinemas" data-row-key="${escapeHtml(rowKey)}" data-film-title="${escapeHtml(filmTitle)}" data-control-position="${position}" aria-expanded="${isExpanded ? "true" : "false"}">` +
          `${label}` +
          `</button>`;
        toggleBottomHtml = makeCinemaToggle(hasDualToggles ? "bottom" : "single");
        if (hasDualToggles) {
          toggleTopHtml = makeCinemaToggle("top");
        }
      }

      const listCls = hasMore && isExpanded ? "cinema-list cinema-list--expanded" : "cinema-list";
      return `<div class="${listCls}">${toggleTopHtml}${itemsHtml}${toggleBottomHtml}</div>`;
    }

    function renderGroupedRowHtml(row, rowIndex, queryLower, stats = null) {
      const rowKey = rowKeyFor(row, rowIndex);
      const isCompact = activeViewMode === "compact";
      const isMobileCompact = isCompact && isMobileCardLayout();
      const titolo = cellPlainText(row, 0);
      const punteggio = cellPlainText(row, 1);
      const consigliato = cellPlainText(row, 2);
      const genere = cellPlainText(row, 3);
      const paesi = cellPlainText(row, 4);
      const anno = cellPlainText(row, 5);
      const durata = cellPlainText(row, 6);
      const trama = cellPlainText(row, 7);
      const regia = cellPlainText(row, 8);
      const castText = cellPlainText(row, 9);
      const groups = Array.isArray(row._cfrActiveGroups) ? row._cfrActiveGroups : applyCinemaGroupOptions(parseShowtimeGroups(row));

      const metaParts = [];
      if (anno !== "N.D.") metaParts.push(escapeHtml(anno));
      if (durata !== "N.D.") metaParts.push(`${escapeHtml(durata)} min`);
      if (groups.length > 0) metaParts.push(`${groups.length} ${groups.length === 1 ? "sala" : "sale"}`);
      const hasVo = groups.some((group) => splitShowtimesText(group.showtimes).vo.length > 0);
      const voPill = hasVo ? `<span class="film-vo-pill" title="Disponibile in versione originale">VO</span>` : "";

      const colFilm =
        `<td class="cell-film">` +
        `<div class="film-cell-sticky" data-row-key="${escapeHtml(rowKey)}">` +
        `<div class="film-cell-title">${escapeHtml(titolo)}</div>` +
        `<div class="film-cell-meta">${metaParts.join(" &middot; ")}${voPill}</div>` +
        `</div>` +
        `</td>`;

      const scoreMuted = punteggio === "0,00" || punteggio === "N.D." ? " score-value--muted" : "";
      const colScore =
        `<td class="cell-score">` +
        `<span class="score-value${scoreMuted}">${escapeHtml(punteggio)}</span>` +
        `<div><span class="advice-badge ${adviceBadgeClass(consigliato)}">${escapeHtml(consigliato)}</span></div>` +
        `</td>`;

      const colCinemas = `<td class="cell-cinemas">${renderGroupedCinemaCell(rowKey, titolo, groups, queryLower, stats)}</td>`;

      if (isMobileCompact) {
        const detailItems = [];
        if (paesi !== "N.D.") {
          detailItems.push(`<div class="film-detail-item"><span class="film-detail-label">Paesi:</span>${escapeHtml(paesi)}</div>`);
        }
        if (trama !== "N.D.") {
          detailItems.push(`<div class="film-detail-item"><span class="film-detail-label">Trama:</span>${escapeHtml(trama).replace(/\n/g, "<br>")}</div>`);
        }
        if (regia !== "N.D.") {
          detailItems.push(`<div class="film-detail-item"><span class="film-detail-label">Regia:</span>${escapeHtml(regia)}</div>`);
        }
        if (castText !== "N.D.") {
          detailItems.push(`<div class="film-detail-item"><span class="film-detail-label">Cast:</span>${escapeHtml(castText)}</div>`);
        }
        const hasExtraDetails = detailItems.length > 0;
        const detailsExpanded = hasExtraDetails && isSectionExpanded(rowKey, expandedDetailsKeys, collapsedDetailsKeys);
        if (stats && hasExtraDetails) {
          stats.expandableCount += 1;
          if (detailsExpanded) stats.expandedCount += 1;
        }
        const detailsPanelId = `film-details-${rowIndex}`;
        const detailsToggleHtml = hasExtraDetails
          ? `<button class="inline-expand-btn film-details-toggle" type="button" data-action="toggle-details" data-row-key="${escapeHtml(rowKey)}" data-film-title="${escapeHtml(titolo)}" aria-expanded="${detailsExpanded ? "true" : "false"}" aria-controls="${detailsPanelId}">${detailsExpanded ? "Nascondi dettagli" : "Dettagli film"}</button>`
          : "";
        const detailsPanelHtml = hasExtraDetails && detailsExpanded
          ? `<div class="film-details-panel" id="${detailsPanelId}">${detailItems.join("")}</div>`
          : "";
        const genreLine = genere !== "N.D." ? `<div class="genre-main">${escapeHtml(genere)}</div>` : "";
        const colGenreCompact = genreLine || hasExtraDetails
          ? `<td class="cell-genre">${genreLine}${detailsToggleHtml}${detailsPanelHtml}</td>`
          : "";
        return `<tr>${colFilm}${colScore}${colGenreCompact}${colCinemas}</tr>`;
      }

      const colGenre =
        `<td class="cell-genre">` +
        `<div class="genre-main">${escapeHtml(genere)}</div>` +
        `<div class="country-sub">${escapeHtml(paesi)}</div>` +
        `</td>`;

      const plotNeedsToggle = isCompact && trama !== "N.D." && trama.length > COMPACT_PLOT_CHAR_LIMIT;
      const plotExpanded = isSectionExpanded(rowKey, expandedPlotKeys, collapsedPlotKeys);
      if (stats && plotNeedsToggle) {
        stats.expandableCount += 1;
        if (plotExpanded) stats.expandedCount += 1;
      }
      const plotCls = plotNeedsToggle && !plotExpanded ? "plot-text plot-text--clamped" : "plot-text";
      const plotToggle = plotNeedsToggle
        ? `<button class="inline-expand-btn" type="button" data-action="toggle-plot" data-row-key="${escapeHtml(rowKey)}" data-film-title="${escapeHtml(titolo)}" aria-expanded="${plotExpanded ? "true" : "false"}">${plotExpanded ? "Riduci" : "Leggi tutto"}</button>`
        : "";
      const colPlot = `<td class="cell-plot"><p class="${plotCls}">${escapeHtml(trama).replace(/\n/g, "<br>")}</p>${plotToggle}</td>`;

      const castList = castText !== "N.D."
        ? castText.split(/\s*,\s*/).map((item) => item.trim()).filter(Boolean)
        : [];
      const castNeedsToggle = isCompact && castList.length > COMPACT_CAST_VISIBLE_COUNT;
      const castExpanded = isSectionExpanded(rowKey, expandedCastKeys, collapsedCastKeys);
      if (stats && castNeedsToggle) {
        stats.expandableCount += 1;
        if (castExpanded) stats.expandedCount += 1;
      }
      const displayedCast = castNeedsToggle && !castExpanded
        ? `${castList.slice(0, COMPACT_CAST_VISIBLE_COUNT).join(", ")}\u2026`
        : castText;
      const castToggle = castNeedsToggle
        ? `<button class="inline-expand-btn" type="button" data-action="toggle-cast" data-row-key="${escapeHtml(rowKey)}" data-film-title="${escapeHtml(titolo)}" aria-expanded="${castExpanded ? "true" : "false"}">${castExpanded ? "Riduci cast" : `+${castList.length - COMPACT_CAST_VISIBLE_COUNT} cast`}</button>`
        : "";
      const colCredits =
        `<td class="cell-credits">` +
        `<div class="director-line">${escapeHtml(regia)}</div>` +
        `<div class="cast-line">${escapeHtml(displayedCast)}</div>` +
        castToggle +
        `</td>`;

      return `<tr>${colFilm}${colScore}${colGenre}${colPlot}${colCredits}${colCinemas}</tr>`;
    }

    function countActiveAdvancedFilters() {
      let count = 0;
      const hasOrigin = Boolean(currentUserOrigin());
      if (hasOrigin) count += 1;
      if (hasOrigin && sortCinemasByDistance) count += 1;
      if (hasOrigin && onlyCinemasWithDistance) count += 1;
      if (hasOrigin && onlyCinemasWithoutDistance) count += 1;
      if (showCinemaAddresses) count += 1;
      if (onlyCinemasWithAddress) count += 1;
      if (onlyCinemasWithoutAddress) count += 1;
      if (includeProvince) count += 1;
      return count;
    }

    function countActiveDrawerFilters() {
      let count = countActiveAdvancedFilters();
      if (isMobileCardLayout() && currentShowtimeRange().active) {
        count += 1;
      }
      return count;
    }

    function renderActiveFilterChips() {
      if (!activeFiltersBar || !activeChipsContainer) {
        return;
      }
      const chips = [];
      const query = String(searchInput?.value || "").trim();
      const start = String(showtimeStart?.value || "");
      const end = String(showtimeEnd?.value || "");
      const origin = currentUserOrigin();

      if (query) chips.push({ key: "search", label: `Ricerca: "${query}"`, kind: "filter" });
      if (start || end) {
        const s = start ? `${start}:00` : "inizio";
        const e = end ? `${end}:00` : "fine";
        chips.push({ key: "showtimes", label: `Orari: ${s} - ${e}`, kind: "filter" });
      }
      if (origin) chips.push({ key: "origin", label: `Da: ${origin}`, kind: "filter" });
      if (origin && sortCinemasByDistance) chips.push({ key: "sort-dist", label: "Cinema per distanza", kind: "filter" });
      if (origin && onlyCinemasWithDistance) chips.push({ key: "with-dist", label: "Solo con distanza", kind: "filter" });
      if (origin && onlyCinemasWithoutDistance) chips.push({ key: "without-dist", label: "Solo senza distanza", kind: "filter" });
      if (showCinemaAddresses) chips.push({ key: "show-addr", label: "Indirizzi visibili", kind: "filter" });
      if (onlyCinemasWithAddress) chips.push({ key: "with-addr", label: "Solo con indirizzo", kind: "filter" });
      if (onlyCinemasWithoutAddress) chips.push({ key: "without-addr", label: "Solo senza indirizzo", kind: "filter" });
      if (includeProvince) chips.push({ key: "province", label: "Inclusa provincia", kind: "filter" });
      if (sortState.column !== null && CANONICAL_COLUMNS[sortState.column]) {
        const col = CANONICAL_COLUMNS[sortState.column];
        const arrow = sortState.direction === "ascending" ? "\u25B2" : "\u25BC";
        chips.push({ key: "sort", label: `Ordine: ${col.shortLabel} ${arrow}`, kind: "sort" });
      }

      if (!chips.length) {
        activeFiltersBar.hidden = true;
        activeChipsContainer.innerHTML = "";
        return;
      }
      activeFiltersBar.hidden = false;
      activeChipsContainer.innerHTML = chips
        .map((chip) => {
          const kindCls = chip.kind === "sort" ? " active-chip--sort" : " active-chip--filter";
          const removeVerb = chip.kind === "sort" ? "Ripristina ordinamento" : "Rimuovi filtro";
          return (
            `<span class="active-chip${kindCls}">${escapeHtml(chip.label)} ` +
            `<button type="button" data-clear-chip="${escapeHtml(chip.key)}" aria-label="${removeVerb} ${escapeHtml(chip.label)}">&times;</button>` +
            `</span>`
          );
        })
        .join("");
    }

    function syncExpandAllButtonState(expandableCount = null, expandedCount = null) {
      if (!toggleExpandAllButton || toggleExpandAllButton.id !== "toggle-expand-all") {
        return;
      }
      const isMobileFull = isMobileFullCardsActive();
      if (activeViewMode === "full" && !isMobileFull) {
        expandAllEffectiveExpanded = true;
        toggleExpandAllButton.disabled = true;
        toggleExpandAllButton.textContent = "Tutti espansi";
        toggleExpandAllButton.setAttribute("aria-pressed", "true");
        return;
      }
      if (isMobileFull) {
        if (expandableCount !== null && expandableCount === 0) {
          expandAllEffectiveExpanded = true;
          toggleExpandAllButton.disabled = true;
          toggleExpandAllButton.textContent = "Tutti espansi";
          toggleExpandAllButton.setAttribute("aria-pressed", "true");
          return;
        }
        let effectiveExpanded = !fullMobileAllCollapsed;
        if (expandableCount !== null && expandedCount !== null && expandableCount > 0) {
          if (expandedCount === 0) {
            effectiveExpanded = false;
          } else if (expandedCount === expandableCount) {
            effectiveExpanded = true;
          }
        }
        expandAllEffectiveExpanded = effectiveExpanded;
        toggleExpandAllButton.disabled = false;
        toggleExpandAllButton.textContent = effectiveExpanded ? "Comprimi tutti" : "Espandi tutti";
        toggleExpandAllButton.setAttribute("aria-pressed", effectiveExpanded ? "true" : "false");
        return;
      }
      let effectiveExpanded = allRowsExpanded;
      if (expandableCount !== null && expandedCount !== null) {
        if (allRowsExpanded && expandableCount > 0 && expandedCount === 0) {
          effectiveExpanded = false;
        } else if (!allRowsExpanded && expandableCount > 0 && expandedCount === expandableCount) {
          effectiveExpanded = true;
        }
      }
      expandAllEffectiveExpanded = effectiveExpanded;
      toggleExpandAllButton.disabled = false;
      toggleExpandAllButton.textContent = effectiveExpanded ? "Comprimi tutti" : "Espandi tutti";
      toggleExpandAllButton.setAttribute("aria-pressed", effectiveExpanded ? "true" : "false");
    }

    function ensureMobileSortOptions() {
      if (!mobileSortSelect || mobileSortSelect.id !== "mobile-sort-select") {
        return;
      }
      const existingValues = Array.from(mobileSortSelect.options || []).map((opt) => String(opt.value));
      const expectedValues = ["", ...CANONICAL_COLUMNS.map((col) => String(col.index))];
      const matchesCanonical =
        existingValues.length === expectedValues.length &&
        expectedValues.every((val, idx) => existingValues[idx] === val);
      if (matchesCanonical) {
        return;
      }
      mobileSortSelect.innerHTML =
        '<option value="">Classifica predefinita</option>' +
        CANONICAL_COLUMNS.map(
          (col) => `<option value="${col.index}">${escapeHtml(col.mobileLabel || col.shortLabel)}</option>`
        ).join("");
    }

    function syncMobileSortControls() {
      const hasSelect = Boolean(mobileSortSelect && mobileSortSelect.id === "mobile-sort-select");
      const hasDirBtn = Boolean(mobileSortDirectionButton && mobileSortDirectionButton.id === "mobile-sort-direction");
      if (!hasSelect && !hasDirBtn) {
        return;
      }
      const activeCol = sortState.column !== null ? CANONICAL_COLUMNS[sortState.column] : null;
      if (hasSelect) {
        mobileSortSelect.value = activeCol ? String(activeCol.index) : "";
      }
      if (hasDirBtn) {
        if (!activeCol) {
          mobileSortDirectionButton.disabled = true;
          if (mobileSortDirectionButton.dataset) {
            mobileSortDirectionButton.dataset.sortDir = "none";
          }
          mobileSortDirectionButton.setAttribute("aria-pressed", "false");
          mobileSortDirectionButton.setAttribute(
            "aria-label",
            "Inverti direzione ordinamento (seleziona prima un criterio)"
          );
          mobileSortDirectionButton.title = "Seleziona un criterio di ordinamento";
          mobileSortDirectionButton.innerHTML =
            '<span class="mobile-sort-dir-icon" aria-hidden="true">&#8597;</span>' +
            '<span class="mobile-sort-dir-label">Ordine</span>';
        } else {
          const isAsc = sortState.direction === "ascending";
          const colLabel = activeCol.mobileLabel || activeCol.shortLabel;
          mobileSortDirectionButton.disabled = false;
          if (mobileSortDirectionButton.dataset) {
            mobileSortDirectionButton.dataset.sortDir = sortState.direction;
          }
          mobileSortDirectionButton.setAttribute("aria-pressed", isAsc ? "false" : "true");
          mobileSortDirectionButton.setAttribute(
            "aria-label",
            isAsc
              ? `Ordinamento crescente per ${colLabel}. Attiva per passare a decrescente`
              : `Ordinamento decrescente per ${colLabel}. Attiva per passare a crescente`
          );
          mobileSortDirectionButton.title = isAsc
            ? "Crescente (clicca per decrescente)"
            : "Decrescente (clicca per crescente)";
          mobileSortDirectionButton.innerHTML = isAsc
            ? '<span class="mobile-sort-dir-icon" aria-hidden="true">&#9650;</span><span class="mobile-sort-dir-label">Cresc.</span>'
            : '<span class="mobile-sort-dir-icon" aria-hidden="true">&#9660;</span><span class="mobile-sort-dir-label">Decr.</span>';
        }
      }
    }

    function syncMobileControlsPlacement(mobileCards) {
      if (mobileControlsPlaced === mobileCards) {
        return;
      }
      if (
        !controlsPrimary ||
        !controlGroupActions ||
        !mobileDrawerControls ||
        mobileDrawerControls.id !== "mobile-drawer-controls" ||
        typeof mobileDrawerControls.appendChild !== "function" ||
        typeof controlGroupActions.insertBefore !== "function"
      ) {
        mobileControlsPlaced = mobileCards;
        return;
      }
      const prevActive = document.activeElement;
      const hadFocusInsideControls = Boolean(
        prevActive && stickyControls && typeof stickyControls.contains === "function" && stickyControls.contains(prevActive)
      );
      if (mobileCards) {
        if (viewModeSwitcher && advancedFiltersToggle && advancedFiltersToggle.parentNode === controlGroupActions) {
          controlGroupActions.insertBefore(viewModeSwitcher, advancedFiltersToggle);
        }
        if (toggleExpandAllButton && toggleExpandAllButton.id === "toggle-expand-all") {
          mobileDrawerControls.appendChild(toggleExpandAllButton);
        }
        if (controlGroupShowtimes) {
          mobileDrawerControls.appendChild(controlGroupShowtimes);
        }
        if (mobileSortBar && mobileSortBar.id === "mobile-sort-bar") {
          mobileDrawerControls.appendChild(mobileSortBar);
        }
        mobileDrawerControls.hidden = false;
      } else {
        if (controlGroupShowtimes && typeof controlsPrimary.insertBefore === "function") {
          controlsPrimary.insertBefore(controlGroupShowtimes, controlGroupActions);
        }
        const refBeforeCounter = counter && counter.parentNode === controlGroupActions ? counter : null;
        if (advancedFiltersToggle && advancedFiltersToggle.id === "advanced-filters-toggle") {
          controlGroupActions.insertBefore(advancedFiltersToggle, refBeforeCounter);
        }
        if (toggleExpandAllButton && toggleExpandAllButton.id === "toggle-expand-all") {
          controlGroupActions.insertBefore(toggleExpandAllButton, refBeforeCounter);
        }
        if (viewModeSwitcher) {
          controlGroupActions.insertBefore(viewModeSwitcher, refBeforeCounter);
        }
        if (mobileSortBar && mobileSortBar.id === "mobile-sort-bar" && stickyControls && typeof stickyControls.insertBefore === "function") {
          const refAfterPrimary = activeFiltersBar?.parentNode === stickyControls
            ? activeFiltersBar
            : advancedFiltersPanel?.parentNode === stickyControls
              ? advancedFiltersPanel
              : null;
          stickyControls.insertBefore(mobileSortBar, refAfterPrimary);
        }
        mobileDrawerControls.hidden = true;
      }
      mobileControlsPlaced = mobileCards;
      if (hadFocusInsideControls && prevActive) {
        const hiddenInDesktopSortBar = Boolean(
          !mobileCards && mobileSortBar && typeof mobileSortBar.contains === "function" && mobileSortBar.contains(prevActive)
        );
        const stillVisible = !prevActive.hidden && !prevActive.closest?.("[hidden]") && !hiddenInDesktopSortBar;
        if (stillVisible) {
          focusElementWithoutScroll(prevActive);
        } else if (advancedFiltersToggle && advancedFiltersToggle.id === "advanced-filters-toggle") {
          focusElementWithoutScroll(advancedFiltersToggle);
        }
      }
    }

    function syncEnhancedControlsUi() {
      const mobileCards = isMobileCardLayout();
      if (document.body?.dataset) {
        document.body.dataset.viewMode = activeViewMode;
        document.body.dataset.mobileCards = mobileCards ? "true" : "false";
        document.body.dataset.rankingUnavailable = isUnavailableRankingView ? "true" : "false";
      }
      if (stickyControls?.dataset && advancedFiltersPanel && advancedFiltersPanel.id === "advanced-filters-panel") {
        stickyControls.dataset.mobileControlsOpen = advancedFiltersPanel.hidden ? "false" : "true";
      }
      syncMobileControlsPlacement(mobileCards);
      if (tableWrap?.classList) {
        tableWrap.classList.toggle("table-wrap--scrollable", activeViewMode === "full" && !mobileCards);
      }
      for (const button of modeButtons) {
        button.setAttribute("aria-pressed", button.dataset.mode === activeViewMode ? "true" : "false");
      }
      syncExpandAllButtonState();
      if (advancedFiltersCount && advancedFiltersCount.id === "advanced-filters-count") {
        const count = countActiveDrawerFilters();
        advancedFiltersCount.textContent = String(count);
        advancedFiltersCount.hidden = count === 0;
        advancedFiltersCount.setAttribute?.("aria-label", `${count} ${count === 1 ? "filtro attivo" : "filtri attivi"}`);
      }
      if (mobileSortActiveBadge && mobileSortActiveBadge.id === "mobile-sort-active-badge") {
        const hasActiveSort = mobileCards && sortState.column !== null && Boolean(CANONICAL_COLUMNS[sortState.column]);
        mobileSortActiveBadge.hidden = !hasActiveSort;
        if (hasActiveSort) {
          const col = CANONICAL_COLUMNS[sortState.column];
          const colLabel = col.mobileLabel || col.shortLabel;
          const dirLabel = sortState.direction === "ascending" ? "crescente" : "decrescente";
          const arrow = sortState.direction === "ascending" ? "\u25B2" : "\u25BC";
          const sortSummary = `Ordinamento attivo: ${colLabel}, ${dirLabel}`;
          mobileSortActiveBadge.textContent = arrow;
          mobileSortActiveBadge.title = sortSummary;
          mobileSortActiveBadge.setAttribute?.("aria-label", sortSummary);
        } else {
          mobileSortActiveBadge.title = "";
          mobileSortActiveBadge.removeAttribute?.("aria-label");
        }
      }
      syncMobileSortControls();
      renderActiveFilterChips();
    }

    function syncStickyMetrics() {
      if (!stickyControls || stickyControls.id !== "sticky-controls" || !document.documentElement?.style) {
        return;
      }
      const stickyDisabled = isStickyControlsDisabled();
      const height = stickyDisabled ? 0 : Math.ceil(stickyControls.getBoundingClientRect?.().height || 0);
      document.documentElement.style.setProperty("--sticky-offset", `${height}px`);
      if (stickyDisabled) {
        stickyControls.classList?.remove("is-stuck");
      }
    }

    function syncFloatingHeader() {
      if (!floatingTheadShell || floatingTheadShell.id !== "floating-thead-shell" || !tableWrap) {
        return;
      }
      const mobileCards = isMobileCardLayout();
      if (mobileCards) {
        floatingTheadShell.hidden = true;
        return;
      }
      const activeTable = activeViewMode === "full" ? table : groupedTable;
      const activeThead = activeTable?.tHead || activeTable?.querySelector?.("thead");
      const activeBodyRows = activeTable?.tBodies?.[0]?.rows?.length || 0;
      const isHorizontalScroll = (tableWrap.scrollWidth || 0) > (tableWrap.clientWidth || 0) + 1;

      if (!isHorizontalScroll || !activeThead || !activeBodyRows) {
        floatingTheadShell.hidden = true;
        return;
      }

      const stickyTop = typeof window.getComputedStyle === "function"
        ? parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue("--sticky-offset")) || 0
        : 0;
      const wrapRect = tableWrap.getBoundingClientRect();
      const theadRect = activeThead.getBoundingClientRect();
      const shouldShow = theadRect.top < stickyTop && wrapRect.bottom > stickyTop + theadRect.height + 24;

      if (!shouldShow) {
        floatingTheadShell.hidden = true;
        return;
      }

      floatingTheadTable?.classList?.toggle("floating-thead-table--grouped", activeTable === groupedTable);
      const nextHtml = activeThead.innerHTML;
      if (lastFloatingTheadTable !== activeTable || lastFloatingTheadHtml !== nextHtml) {
        floatingTheadContent.innerHTML = nextHtml;
        if (typeof floatingTheadContent.querySelectorAll === "function") {
          for (const btn of floatingTheadContent.querySelectorAll("button")) {
            btn.setAttribute?.("tabindex", "-1");
          }
        }
        lastFloatingTheadTable = activeTable;
        lastFloatingTheadHtml = nextHtml;
      }
      const realThs = Array.from(activeThead.querySelectorAll("th"));
      const cloneThs = Array.from(floatingTheadContent.querySelectorAll("th"));
      const scrollLeft = tableWrap.scrollLeft || 0;
      let totalWidth = 0;
      for (let idx = 0; idx < realThs.length && idx < cloneThs.length; idx += 1) {
        const colWidth = realThs[idx].getBoundingClientRect().width;
        cloneThs[idx].style.width = `${colWidth}px`;
        cloneThs[idx].style.minWidth = `${colWidth}px`;
        cloneThs[idx].style.maxWidth = `${colWidth}px`;
        if (cloneThs[idx].classList?.contains(TITLE_COLUMN_CLASS)) {
          cloneThs[idx].style.transform = scrollLeft > 0 ? `translate3d(${scrollLeft}px, 0, 0)` : "";
        } else if (cloneThs[idx].style?.transform) {
          cloneThs[idx].style.transform = "";
        }
        totalWidth += colWidth;
      }
      floatingTheadTable.style.width = `${totalWidth}px`;
      floatingTheadShell.style.left = `${wrapRect.left}px`;
      floatingTheadShell.style.width = `${wrapRect.width}px`;
      floatingTheadTrack.style.transform = `translate3d(${-scrollLeft}px, 0, 0)`;
      floatingTheadShell.hidden = false;
    }

    function buildGroupedButtonState(actionBtn, { restoreFocus = true } = {}) {
      if (!actionBtn) {
        return null;
      }
      const rowEl = actionBtn.closest?.("tr");
      const renderedRows = groupedTbody && typeof groupedTbody.querySelectorAll === "function"
        ? Array.from(groupedTbody.querySelectorAll("tr"))
        : [];
      const rowIndex = rowEl ? renderedRows.indexOf(rowEl) : -1;
      return {
        container: "tbody",
        action: String(actionBtn.dataset?.action || ""),
        rowKey: String(actionBtn.dataset?.rowKey || ""),
        filmTitle: String(actionBtn.dataset?.filmTitle || rowEl?.querySelector?.(".film-cell-title")?.textContent?.trim() || ""),
        key: String(actionBtn.dataset?.key || ""),
        cinemaName: String(actionBtn.dataset?.cinemaName || ""),
        showtimeScope: String(actionBtn.dataset?.showtimeScope || ""),
        controlPosition: String(actionBtn.dataset?.controlPosition || ""),
        wasExpanded: actionBtn.getAttribute?.("aria-expanded") === "true",
        rowIndex: rowIndex >= 0 ? rowIndex : 0,
        restoreFocus: Boolean(restoreFocus),
      };
    }

    function captureGroupedFocusState() {
      const active = document.activeElement;
      if (!active) {
        return null;
      }
      if (groupedThead && typeof groupedThead.contains === "function" && groupedThead.contains(active)) {
        const sortBtn = active.closest?.("button[data-column]");
        if (sortBtn) {
          return {
            container: "thead",
            column: String(sortBtn.dataset?.column || ""),
            restoreFocus: true,
          };
        }
        return null;
      }
      if (!groupedTbody || typeof groupedTbody.contains !== "function" || !groupedTbody.contains(active)) {
        return null;
      }
      const actionBtn = active.closest?.("button[data-action]");
      if (!actionBtn) {
        return null;
      }
      return buildGroupedButtonState(actionBtn, { restoreFocus: true });
    }

    function findGroupedFocusTarget(state) {
      if (!state || !isGroupedViewActive()) {
        return null;
      }
      if (state.container === "thead") {
        if (!groupedThead || typeof groupedThead.querySelectorAll !== "function") {
          return null;
        }
        const sortBtns = Array.from(groupedThead.querySelectorAll("button[data-column]"));
        return sortBtns.find((btn) => String(btn.dataset?.column || "") === state.column) || null;
      }
      if (state.container !== "tbody" || !groupedTbody || typeof groupedTbody.querySelectorAll !== "function") {
        return null;
      }
      const buttons = Array.from(groupedTbody.querySelectorAll("button[data-action]"));
      const matchesRow = (btn) => {
        if (state.rowKey && btn.dataset?.rowKey === state.rowKey) return true;
        if (state.filmTitle && btn.dataset?.filmTitle === state.filmTitle) return true;
        return false;
      };

      let match = null;
      if (state.action === "toggle-showtimes") {
        if (state.key && state.showtimeScope) {
          match = buttons.find(
            (btn) => btn.dataset?.action === "toggle-showtimes"
              && btn.dataset?.key === state.key
              && btn.dataset?.showtimeScope === state.showtimeScope
          );
        }
        if (!match && state.key) {
          match = buttons.find(
            (btn) => btn.dataset?.action === "toggle-showtimes" && btn.dataset?.key === state.key
          );
        }
        if (!match && state.cinemaName) {
          match = buttons.find(
            (btn) => btn.dataset?.action === "toggle-showtimes"
              && matchesRow(btn)
              && btn.dataset?.cinemaName === state.cinemaName
          );
        }
        if (!match) {
          match = buttons.find(
            (btn) => btn.dataset?.action === "toggle-cinemas" && matchesRow(btn)
          );
        }
      } else if (state.action === "toggle-cinemas") {
        if (state.controlPosition === "top" || state.controlPosition === "bottom") {
          match = buttons.find(
            (btn) => btn.dataset?.action === "toggle-cinemas"
              && btn.dataset?.rowKey === state.rowKey
              && btn.dataset?.controlPosition === state.controlPosition
          );
        }
        if (!match && state.rowKey) {
          match = buttons.find(
            (btn) => btn.dataset?.action === "toggle-cinemas" && btn.dataset?.rowKey === state.rowKey
          );
        }
        if (!match && state.filmTitle) {
          match = buttons.find(
            (btn) => btn.dataset?.action === "toggle-cinemas" && btn.dataset?.filmTitle === state.filmTitle
          );
        }
      } else if (state.action) {
        if (state.rowKey) {
          match = buttons.find(
            (btn) => btn.dataset?.action === state.action && btn.dataset?.rowKey === state.rowKey
          );
        }
        if (!match && state.filmTitle) {
          match = buttons.find(
            (btn) => btn.dataset?.action === state.action && btn.dataset?.filmTitle === state.filmTitle
          );
        }
      }

      if (!match) {
        match = buttons.find((btn) => matchesRow(btn));
      }

      if (!match) {
        if (filteredEmptyState && !filteredEmptyState.hidden && emptyResetButton) {
          return emptyResetButton;
        }
        const renderedRows = Array.from(groupedTbody.querySelectorAll("tr"));
        const matchingRow = renderedRows.find((tr) => {
          const titleText = (tr.querySelector?.(".film-cell-title")?.textContent || "").trim();
          return Boolean(state.filmTitle && titleText === state.filmTitle);
        });
        if (matchingRow) {
          if (state.restoreFocus !== false) {
            matchingRow.setAttribute?.("tabindex", "-1");
          }
          return matchingRow;
        }
        if (renderedRows.length) {
          const fallbackRow = renderedRows[Math.min(state.rowIndex || 0, renderedRows.length - 1)];
          const fallbackBtn = fallbackRow?.querySelector?.("button[data-action]");
          if (fallbackBtn) {
            return fallbackBtn;
          }
          if (fallbackRow) {
            if (state.restoreFocus !== false) {
              fallbackRow.setAttribute?.("tabindex", "-1");
            }
            return fallbackRow;
          }
        }
      }
      return match || null;
    }

    function focusElementWithoutScroll(element) {
      if (!element || typeof element.focus !== "function") {
        return false;
      }
      if (element.hidden || element.closest?.("[hidden]")) {
        return false;
      }
      const scrollX = window.scrollX || 0;
      const scrollY = window.scrollY || 0;
      try {
        element.focus({ preventScroll: true });
      } catch (error) {
        element.focus();
      }
      if (
        typeof window.scrollTo === "function" &&
        ((window.scrollX || 0) !== scrollX || (window.scrollY || 0) !== scrollY)
      ) {
        window.scrollTo(scrollX, scrollY);
      }
      return true;
    }

    function getEffectiveViewportTopOffset(useGrouped = isGroupedViewActive()) {
      const stickyTop = typeof window.getComputedStyle === "function"
        ? parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue("--sticky-offset")) || 0
        : 0;
      if (isMobileCardLayout()) {
        return stickyTop;
      }
      const activeThead = useGrouped
        ? groupedThead
        : (table?.tHead || table?.querySelector?.("thead"));
      const theadHeight = activeThead && typeof activeThead.getBoundingClientRect === "function"
        ? Math.max(0, Math.ceil(activeThead.getBoundingClientRect().height || 0))
        : 0;
      return stickyTop + theadHeight;
    }

    function ensureCollapsedTargetInViewport(target) {
      if (!target || typeof target.getBoundingClientRect !== "function" || typeof window.scrollTo !== "function") {
        return;
      }
      const vh = Number(window.innerHeight) || 0;
      if (vh <= 0) {
        return;
      }
      const effectiveTop = getEffectiveViewportTopOffset(true);
      const targetRect = target.getBoundingClientRect();
      const rowEl = target.closest?.("tr");
      const rowRect = rowEl && typeof rowEl.getBoundingClientRect === "function" ? rowEl.getBoundingClientRect() : targetRect;
      const margin = 12;
      const topBound = effectiveTop + margin;
      const bottomBound = vh - margin;

      const currentY = window.scrollY || 0;
      const availableHeight = Math.max(80, vh - topBound - margin);
      const rowTopAboveBound = rowRect.top < topBound;
      const targetOutOfView = targetRect.top < topBound || targetRect.bottom > bottomBound;

      let nextY = currentY;
      if (rowRect.height <= availableHeight) {
        if (!rowTopAboveBound && !targetOutOfView) {
          return;
        }
        if (!rowTopAboveBound && targetRect.bottom > bottomBound) {
          const shiftDown = Math.min(
            Math.max(0, rowRect.top - topBound),
            Math.max(rowRect.bottom, targetRect.bottom) - bottomBound
          );
          nextY = Math.max(0, Math.round(currentY + shiftDown));
        } else {
          nextY = Math.max(0, Math.round(currentY + rowRect.top - topBound));
        }
      } else {
        const comfortableTopMax = topBound + Math.round(availableHeight * 0.6);
        if (!rowTopAboveBound && rowRect.top <= comfortableTopMax) {
          return;
        }
        nextY = Math.max(0, Math.round(currentY + rowRect.top - topBound));
      }

      if (nextY !== currentY) {
        window.scrollTo(window.scrollX || 0, nextY);
        updateVisibleFilmAnchor();
      }
    }

    function restoreGroupedFocusState(state) {
      const target = findGroupedFocusTarget(state);
      if (target) {
        if (state?.restoreFocus !== false) {
          focusElementWithoutScroll(target);
        }
        if (
          state?.action === "toggle-cinemas" &&
          state.wasExpanded &&
          (state.controlPosition === "bottom" || state.controlPosition === "top" || state.controlPosition === "single")
        ) {
          ensureCollapsedTargetInViewport(target);
        }
      }
    }

    function rowElementKey(rowEl) {
      return rowEl?.dataset?.rowKey
        || rowEl?.querySelector?.("[data-row-key]")?.dataset?.rowKey
        || "";
    }

    function captureTopVisibleFilmReference({ useGrouped = isGroupedViewActive() } = {}) {
      if (typeof window.scrollY !== "number" || window.scrollY <= 40) {
        return null;
      }
      const effectiveTop = getEffectiveViewportTopOffset(useGrouped);
      const sourceContainer = useGrouped ? groupedTbody : tbody;
      const rows = typeof sourceContainer?.querySelectorAll === "function"
        ? Array.from(sourceContainer.querySelectorAll("tr"))
        : [];
      for (const rowEl of rows) {
        if (rowEl.hidden || typeof rowEl.getBoundingClientRect !== "function") {
          continue;
        }
        const rect = rowEl.getBoundingClientRect();
        if (rect.height > 0 && rect.bottom > effectiveTop + 12) {
          const rowKey = rowElementKey(rowEl);
          if (rowKey) {
            return { rowKey, offsetFromSticky: Math.max(0, rect.top - effectiveTop) };
          }
        }
      }
      return null;
    }

    function updateVisibleFilmAnchor() {
      if (isHandlingViewportTransition) {
        return;
      }
      // Do not overwrite the pre-transition anchor if CSS @media has already flipped before handleViewportLayoutChange runs.
      if (hasEnhancedUi() && isMobileCardLayout() !== lastMobileCardLayout) {
        return;
      }
      if (typeof window.scrollY !== "number" || window.scrollY <= 40) {
        lastVisibleFilmAnchor = null;
        return;
      }
      const ref = captureTopVisibleFilmReference({ useGrouped: isGroupedViewActive() });
      if (ref) {
        lastVisibleFilmAnchor = ref;
      }
    }

    function restoreTopVisibleFilmReference(ref) {
      if (!ref?.rowKey || typeof window.scrollTo !== "function") {
        return;
      }
      const groupedTarget = isGroupedViewActive();
      const effectiveTop = getEffectiveViewportTopOffset(groupedTarget);
      const targetContainer = groupedTarget ? groupedTbody : tbody;
      const rows = typeof targetContainer?.querySelectorAll === "function"
        ? Array.from(targetContainer.querySelectorAll("tr"))
        : [];
      const match = rows.find((tr) => !tr.hidden && rowElementKey(tr) === ref.rowKey);
      if (!match || typeof match.getBoundingClientRect !== "function") {
        return;
      }
      const rect = match.getBoundingClientRect();
      if (rect.height <= 0) {
        return;
      }
      const desiredOffset = Math.min(Math.max(0, ref.offsetFromSticky || 0), 24);
      const targetY = Math.max(0, Math.round((window.scrollY || 0) + rect.top - effectiveTop - desiredOffset));
      if (Math.abs(targetY - (window.scrollY || 0)) > 8) {
        window.scrollTo(window.scrollX || 0, targetY);
      }
    }

    function updateStickyShadow() {
      if (!stickyControls || stickyControls.id !== "sticky-controls" || !stickyControls.classList) {
        return;
      }
      if (isStickyControlsDisabled()) {
        stickyControls.classList.remove("is-stuck");
        return;
      }
      const rect = stickyControls.getBoundingClientRect?.();
      if (!rect) return;
      stickyControls.classList.toggle("is-stuck", rect.top <= 1 && (window.scrollY || 0) > 10);
    }

    function renderOrSyncGroupedHeader() {
      if (!groupedThead) {
        return;
      }
      const defs = GROUPED_COLUMNS[activeViewMode] || GROUPED_COLUMNS.compact;
      const existingThs = typeof groupedThead.querySelectorAll === "function"
        ? Array.from(groupedThead.querySelectorAll("th"))
        : [];
      const existingButtons = typeof groupedThead.querySelectorAll === "function"
        ? Array.from(groupedThead.querySelectorAll("button[data-column]"))
        : [];
      const expectedButtonCount = defs.reduce((sum, def) => sum + 1 + def.subSorts.length, 0);
      if (existingThs.length !== defs.length || existingButtons.length !== expectedButtonCount) {
        groupedThead.innerHTML = renderGroupedHeaderHtml();
        return;
      }
      for (let idx = 0; idx < defs.length; idx += 1) {
        const def = defs[idx];
        const th = existingThs[idx];
        const primaryDir = sortDirectionForColumn(def.primary);
        const activeSub = def.subSorts.find((subIdx) => sortState.column === subIdx);
        const thAriaSort = primaryDir !== "none" ? primaryDir : activeSub !== undefined ? sortState.direction : "none";
        th.setAttribute("aria-sort", thAriaSort);
      }
      for (const button of existingButtons) {
        const colIndex = Number(button.dataset?.column);
        const dir = sortDirectionForColumn(colIndex);
        if (button.dataset) {
          button.dataset.sortDir = dir;
        }
        button.setAttribute("data-sort-dir", dir);
        button.setAttribute("aria-pressed", dir !== "none" ? "true" : "false");
      }
    }

    function renderEnhancedView(visibleCount, queryLower) {
      const actionState = pendingGroupedAction;
      pendingGroupedAction = null;
      if (!hasEnhancedUi()) {
        return;
      }
      const groupedActive = isGroupedViewActive();
      const previousFocus = groupedActive ? (actionState || captureGroupedFocusState()) : null;
      syncEnhancedControlsUi();
      if (filteredEmptyState && filteredEmptyState.id === "filtered-empty-state") {
        filteredEmptyState.hidden = !(tbody.rows.length > 0 && visibleCount === 0 && !isUnavailableRankingView);
      }
      if (!groupedActive) {
        syncVisibleShowtimeGroupHeights();
      } else {
        const defs = GROUPED_COLUMNS[activeViewMode] || GROUPED_COLUMNS.compact;
        if (groupedColgroup) {
          groupedColgroup.innerHTML = defs.map((col) => `<col style="width: ${col.width};">`).join("");
        }
        renderOrSyncGroupedHeader();
        const visibleRows = allRows().filter((row) => !row.hidden);
        const expansionStats = { expandableCount: 0, expandedCount: 0 };
        groupedTbody.innerHTML = visibleRows
          .map((row, index) => renderGroupedRowHtml(row, index, queryLower, expansionStats))
          .join("");
        syncExpandAllButtonState(expansionStats.expandableCount, expansionStats.expandedCount);
        if (previousFocus) {
          restoreGroupedFocusState(previousFocus);
        }
      }
      syncStickyMetrics();
      updateStickyShadow();
      syncFloatingHeader();
      updateVisibleFilmAnchor();
    }

    function handleViewportLayoutChange() {
      if (isHandlingViewportTransition) {
        return;
      }
      isHandlingViewportTransition = true;
      let restoredAnchorRef = null;
      try {
        const nextMobileCardLayout = isMobileCardLayout();
        if (nextMobileCardLayout !== lastMobileCardLayout) {
          const prevGroupedActive = hasEnhancedUi() && (activeViewMode !== "full" || lastMobileCardLayout);
          const anchorRef = lastVisibleFilmAnchor || captureTopVisibleFilmReference({ useGrouped: prevGroupedActive });
          lastMobileCardLayout = nextMobileCardLayout;
          if (hasEnhancedUi()) {
            const visibleCount = allRows().filter((row) => !row.hidden).length;
            const queryLower = String(searchInput?.value || "").trim().toLocaleLowerCase("it-IT");
            renderEnhancedView(visibleCount, queryLower);
            restoreTopVisibleFilmReference(anchorRef);
            restoredAnchorRef = anchorRef;
            syncStickyMetrics();
            updateStickyShadow();
            syncFloatingHeader();
          }
        } else {
          syncVisibleShowtimeGroupHeights();
          syncStickyMetrics();
          updateStickyShadow();
          syncFloatingHeader();
        }
      } finally {
        isHandlingViewportTransition = false;
      }
      const nextAnchor = captureTopVisibleFilmReference({ useGrouped: isGroupedViewActive() });
      if (nextAnchor) {
        lastVisibleFilmAnchor = nextAnchor;
      } else if (restoredAnchorRef) {
        lastVisibleFilmAnchor = restoredAnchorRef;
      } else {
        updateVisibleFilmAnchor();
      }
    }

    function bindMediaQueryListeners() {
      if (mediaListenersBound || typeof window.matchMedia !== "function") {
        return;
      }
      mediaListenersBound = true;
      const attach = (query, handler) => {
        const mql = window.matchMedia(query);
        if (!mql) return;
        if (typeof mql.addEventListener === "function") {
          mql.addEventListener("change", handler);
        } else if (typeof mql.addListener === "function") {
          mql.addListener(handler);
        }
      };
      attach(MOBILE_CARD_LAYOUT_QUERY, handleViewportLayoutChange);
      attach(SHORT_VIEWPORT_QUERY, () => {
        syncStickyMetrics();
        updateStickyShadow();
        syncFloatingHeader();
      });
    }

    function setViewMode(mode) {
      if (!VALID_VIEW_MODES.includes(mode) || mode === activeViewMode) {
        return;
      }
      activeViewMode = mode;
      if (mode === "full") {
        fullMobileAllCollapsed = false;
      }
      writeStoredViewMode(mode);
      updateFilter();
    }

    function tagDefaultRankOrder() {
      allRows().forEach((row, index) => {
        if (row.dataset) {
          row.dataset.rankIndex = String(index);
          const title = (row.cells?.[0]?.textContent || "").trim();
          const year = (row.cells?.[5]?.textContent || "").trim();
          row.dataset.rowKey = `${title}::${year}::${index}`;
        }
      });
    }

    function restoreDefaultRankOrder() {
      const rows = allRows();
      rows.sort((rowA, rowB) => Number(rowA.dataset?.rankIndex ?? 0) - Number(rowB.dataset?.rankIndex ?? 0));
      if (typeof tbody.append === "function" && rows.length) {
        tbody.append(...rows);
      }
      resetSortState();
    }

    function clearAllUserFilters() {
      const city = distanceStateCity();
      if (searchInput) searchInput.value = "";
      if (showtimeStart) showtimeStart.value = "";
      if (showtimeEnd) showtimeEnd.value = "";
      onlyCinemasWithDistance = false;
      onlyCinemasWithoutDistance = false;
      sortCinemasByDistance = false;
      onlyCinemasWithAddress = false;
      onlyCinemasWithoutAddress = false;
      showCinemaAddresses = false;
      const hadProvince = includeProvince;
      const hadOrigin = Boolean(currentUserOrigin());
      includeProvince = false;
      writeStoredBoolean(ONLY_CINEMAS_WITH_DISTANCE_STORAGE_KEY, false, city);
      writeStoredBoolean(ONLY_CINEMAS_WITHOUT_DISTANCE_STORAGE_KEY, false, city);
      writeStoredBoolean(SORT_CINEMAS_BY_DISTANCE_STORAGE_KEY, false, city);
      writeStoredBoolean(ONLY_CINEMAS_WITH_ADDRESS_STORAGE_KEY, false, city);
      writeStoredBoolean(ONLY_CINEMAS_WITHOUT_ADDRESS_STORAGE_KEY, false, city);
      writeStoredBoolean(SHOW_CINEMA_ADDRESSES_STORAGE_KEY, false);
      writeStoredBoolean(INCLUDE_PROVINCE_STORAGE_KEY, false, city);
      restoreDefaultRankOrder();
      syncDistanceControlValues();
      if (hadOrigin) {
        removeUserOrigin();
      } else if (hadProvince) {
        loadCity(activeCity || DEFAULT_CITY);
      } else {
        updateFilter();
      }
    }

    function resetSortState() {
      sortState = { column: null, direction: "ascending" };
      for (const cell of headerCells) {
        cell.setAttribute("aria-sort", "none");
      }
      for (const button of sortButtons) {
        button.setAttribute("aria-pressed", "false");
      }
    }

    function cellSortValue(row, columnIndex) {
      const cell = row.cells[columnIndex];
      if (!cell) {
        return "";
      }
      return cell.dataset.sortValue ?? cell.textContent.trim();
    }

    function compareRows(rowA, rowB, columnIndex, sortType) {
      const valueA = cellSortValue(rowA, columnIndex);
      const valueB = cellSortValue(rowB, columnIndex);
      if (sortType === "number") {
        const numberA = Number(valueA);
        const numberB = Number(valueB);
        const hasNumberA = Number.isFinite(numberA);
        const hasNumberB = Number.isFinite(numberB);
        if (hasNumberA && hasNumberB && numberA !== numberB) {
          return numberA - numberB;
        }
        if (hasNumberA !== hasNumberB) {
          return hasNumberA ? -1 : 1;
        }
      }
      return String(valueA).localeCompare(String(valueB), "it-IT", {
        numeric: true,
        sensitivity: "base",
      });
    }

    function updateSortState(columnIndex, direction) {
      for (const cell of headerCells) {
        cell.setAttribute("aria-sort", "none");
      }
      headerCells[columnIndex]?.setAttribute("aria-sort", direction);
      for (const button of sortButtons) {
        button.setAttribute("aria-pressed", "false");
      }
      sortButtons[columnIndex]?.setAttribute("aria-pressed", "true");
    }

    function sortBy(columnIndex, sortType, explicitDirection = null) {
      const colDef = CANONICAL_COLUMNS[columnIndex];
      const resolvedSortType = sortType || colDef?.sortType || "text";
      const nextDirection =
        explicitDirection === "ascending" || explicitDirection === "descending"
          ? explicitDirection
          : sortState.column === columnIndex && sortState.direction === "ascending"
            ? "descending"
            : "ascending";
      sortState = { column: columnIndex, direction: nextDirection };
      const rows = allRows();
      rows.sort((rowA, rowB) => {
        const result = compareRows(rowA, rowB, columnIndex, resolvedSortType);
        return nextDirection === "ascending" ? result : -result;
      });
      tbody.append(...rows);
      updateSortState(columnIndex, nextDirection);
      updateFilter();
    }

    // 6. API rendering and fallback helpers
    function escapeHtml(value) {
      return String(value ?? "N.D.")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#x27;");
    }

    function displayValue(value) {
      if (value === null || value === undefined || value === "") {
        return "N.D.";
      }
      return String(value);
    }

    function joinValues(value) {
      if (Array.isArray(value)) {
        return value.length ? value.join(", ") : "N.D.";
      }
      return displayValue(value);
    }

    function ratingToNumber(value) {
      if (value === null || value === undefined || value === "" || value === "N.D.") {
        return 0;
      }
      const number = Number(String(value).replace(",", "."));
      return Number.isFinite(number) ? number : 0;
    }

    function formatRating(value) {
      return ratingToNumber(value).toFixed(2).replace(".", ",");
    }

    function combineShowtimes(showtimeInfo) {
      if (!showtimeInfo || showtimeInfo === "N.D.") {
        return "N.D.";
      }
      if (Array.isArray(showtimeInfo)) {
        return showtimeInfo.length ? showtimeInfo.join(", ") : "N.D.";
      }
      if (typeof showtimeInfo !== "object") {
        return displayValue(showtimeInfo);
      }
      const normal = Array.isArray(showtimeInfo.orari) ? showtimeInfo.orari : [];
      const vo = Array.isArray(showtimeInfo.orari_vo) ? showtimeInfo.orari_vo : [];
      const parts = [];
      if (normal.length) parts.push(normal.join(", "));
      if (vo.length) parts.push(`VO: ${vo.join(", ")}`);
      return parts.length ? parts.join(" | ") : "N.D.";
    }

    function optionalText(value) {
      const text = String(value ?? "").trim();
      return text && text !== "N.D." ? text : "";
    }

    function cinemaGroupFromShowtimeInfo(cinema, showtimeInfo) {
      return {
        cinemaName: optionalText(cinema),
        cinemaAddress: optionalText(showtimeInfo?.indirizzo),
        cinemaDistance: optionalText(showtimeInfo?.distance_label),
        cinemaDistanceKm: distanceKmValue(showtimeInfo?.distance_km),
        isAggregate: Boolean(showtimeInfo?.is_aggregate),
        addressResolutionStatus: optionalText(showtimeInfo?.address_resolution_status),
        showtimes: combineShowtimes(showtimeInfo),
      };
    }

    function cinemaLabelWithDetails(cinema, showtimeInfo) {
      return cinemaDisplayText(cinemaGroupFromShowtimeInfo(cinema, showtimeInfo));
    }

    function cellHtml(value, sortValue = value, className = "") {
      const text = displayValue(value);
      const classAttr = className ? ` class="${escapeHtml(className)}"` : "";
      return `<td${classAttr} data-sort-value="${escapeHtml(sortValue)}">${escapeHtml(text).replace(/\n/g, "<br>")}</td>`;
    }

    function showtimeGroupsFromCinemaOrari(cinemaOrari) {
      return Object.entries(cinemaOrari)
        .map(([cinema, showtimeInfo]) => cinemaGroupFromShowtimeInfo(cinema, showtimeInfo))
        .filter((group) => group.cinemaName || (group.showtimes && group.showtimes !== "N.D."));
    }

    function movieRow(movie) {
      const valutazioni = movie.valutazioni || {};
      const cinemaOrari = movie.cinema_orari && typeof movie.cinema_orari === "object" && !Array.isArray(movie.cinema_orari)
        ? movie.cinema_orari
        : {};
      const showtimeGroups = showtimeGroupsFromCinemaOrari(cinemaOrari);
      const cinemaNames = showtimeGroups.map((group) => cinemaDisplayText(group));
      const showtimes = showtimeGroups.map((group) => group.showtimes);
      const rating = ratingToNumber(valutazioni["MYMONETRO"]);
      const duration = Number(movie.durata_minuti);
      return `<tr data-showtime-groups="${escapeHtml(JSON.stringify(showtimeGroups))}">`
        + cellHtml(movie.titolo, displayValue(movie.titolo).toLocaleUpperCase("it-IT"), TITLE_COLUMN_CLASS)
        + cellHtml(formatRating(valutazioni["MYMONETRO"]), rating)
        + cellHtml(movie.consigliato)
        + cellHtml(joinValues(movie.genere))
        + cellHtml(joinValues(movie.paesi))
        + cellHtml(movie.anno)
        + cellHtml(movie.durata_minuti, Number.isFinite(duration) ? duration : "")
        + cellHtml(movie.trama)
        + cellHtml(joinValues(movie.regia))
        + cellHtml(joinValues(movie.cast))
        + showtimeCellHtml(showtimeGroups, "cinema", cinemaNames.join(" "))
        + showtimeCellHtml(showtimeGroups, "showtimes", showtimes.join(" "))
        + "</tr>";
    }

    function sortedMovies(movies) {
      return [...movies].sort((movieA, movieB) => {
        const ratingA = ratingToNumber(movieA.valutazioni?.["MYMONETRO"]);
        const ratingB = ratingToNumber(movieB.valutazioni?.["MYMONETRO"]);
        if (ratingA !== ratingB) {
          return ratingB - ratingA;
        }
        return displayValue(movieA.titolo).localeCompare(displayValue(movieB.titolo), "it-IT", {
          numeric: true,
          sensitivity: "base",
        });
      });
    }

    function hasOnlyAggregateCinemaGroups(movies) {
      let hasAnyGroup = false;
      for (const movie of movies) {
        const cinemaOrari = movie?.cinema_orari;
        if (!cinemaOrari || typeof cinemaOrari !== "object" || Array.isArray(cinemaOrari)) {
          continue;
        }
        for (const showtimeInfo of Object.values(cinemaOrari)) {
          if (!showtimeInfo || typeof showtimeInfo !== "object") {
            continue;
          }
          hasAnyGroup = true;
          const isAggregate = Boolean(showtimeInfo.is_aggregate)
            || String(showtimeInfo.address_resolution_status || "").trim() === "aggregate_area";
          if (!isAggregate) {
            return false;
          }
        }
      }
      return hasAnyGroup;
    }

    function isAggregateShowtimeInfo(showtimeInfo) {
      return Boolean(showtimeInfo?.is_aggregate || showtimeInfo?.isAggregate)
        || String(showtimeInfo?.address_resolution_status || showtimeInfo?.addressResolutionStatus || "").trim() === "aggregate_area";
    }

    function movieHasAggregateOnlyGroups(movie) {
      const cinemaOrari = movie?.cinema_orari;
      if (!cinemaOrari || typeof cinemaOrari !== "object" || Array.isArray(cinemaOrari)) {
        return false;
      }
      let hasGroup = false;
      for (const showtimeInfo of Object.values(cinemaOrari)) {
        if (!showtimeInfo || typeof showtimeInfo !== "object") {
          continue;
        }
        hasGroup = true;
        if (!isAggregateShowtimeInfo(showtimeInfo)) {
          return false;
        }
      }
      return hasGroup;
    }

    function movieHasAnyRealGroups(movie) {
      const cinemaOrari = movie?.cinema_orari;
      if (!cinemaOrari || typeof cinemaOrari !== "object" || Array.isArray(cinemaOrari)) {
        return false;
      }
      for (const showtimeInfo of Object.values(cinemaOrari)) {
        if (!showtimeInfo || typeof showtimeInfo !== "object") {
          continue;
        }
        if (!isAggregateShowtimeInfo(showtimeInfo)) {
          return true;
        }
      }
      return false;
    }

    function shouldHideAggregateOnlyRows(movies, metadata, scope) {
      const hasRealGroups = movies.some(movieHasAnyRealGroups);
      const hasAggregateOnlyGroups = movies.some(movieHasAggregateOnlyGroups);
      if (!hasRealGroups || !hasAggregateOnlyGroups) {
        return false;
      }
      if (scope === "province") {
        return true;
      }
      return scope === "city" && Boolean(metadata?.city_cinema_expansion_used);
    }

    function isAggregateOnlyRow(row) {
      const groups = parseShowtimeGroups(row);
      if (!groups.length) {
        return false;
      }
      return groups.every((group) => isAggregateShowtimeInfo(group));
    }

    function injectAggregateToggleStyles() {
      if (typeof document.createElement !== "function" || !document.head) {
        return;
      }
      const existing = document.getElementById("aggregate-toggle-styles");
      if (existing && existing.id === "aggregate-toggle-styles") {
        return;
      }
      const style = document.createElement("style");
      style.id = "aggregate-toggle-styles";
      style.textContent = `
        .aggregate-toggle-container {
          margin: 10px 0 14px;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.75rem;
          color: var(--muted);
          font-size: 13px;
        }
        .aggregate-toggle-message {
          margin: 0;
          min-width: 0;
          flex: 1 1 auto;
        }
        .aggregate-toggle-button {
          min-height: 38px;
          padding: 0 12px;
          border-radius: 6px;
          border: 1px solid rgba(0,0,0,0.15);
          background: var(--background);
          color: var(--text);
          font-weight: 700;
          cursor: pointer;
        }
      `;
      document.head.appendChild(style);
    }

    function ensureAggregateToggleUI() {
      if (!statusElement) {
        return;
      }
      if (!aggregateToggleContainer) {
        const existingContainer = document.getElementById("aggregate-toggle-container");
        if (existingContainer && existingContainer.id === "aggregate-toggle-container") {
          aggregateToggleContainer = existingContainer;
          aggregateToggleMessage = document.getElementById("aggregate-toggle-message");
          aggregateToggleButton = document.getElementById("aggregate-toggle-button");
          if (aggregateToggleButton && !aggregateToggleButton.dataset?.cfrAggregateBound) {
            if (aggregateToggleButton.dataset) {
              aggregateToggleButton.dataset.cfrAggregateBound = "1";
            }
            aggregateToggleButton.addEventListener("click", () => {
              showAggregateRows = !showAggregateRows;
              updateAggregateToggleUI();
              updateFilter();
            });
          }
        } else if (typeof document.createElement === "function") {
          injectAggregateToggleStyles();
          aggregateToggleContainer = document.createElement("div");
          aggregateToggleContainer.id = "aggregate-toggle-container";
          aggregateToggleContainer.className = "aggregate-toggle-container";

          aggregateToggleMessage = document.createElement("p");
          aggregateToggleMessage.id = "aggregate-toggle-message";
          aggregateToggleMessage.className = "aggregate-toggle-message";

          aggregateToggleButton = document.createElement("button");
          aggregateToggleButton.id = "aggregate-toggle-button";
          aggregateToggleButton.type = "button";
          aggregateToggleButton.className = "aggregate-toggle-button";
          aggregateToggleButton.addEventListener("click", () => {
            showAggregateRows = !showAggregateRows;
            updateAggregateToggleUI();
            updateFilter();
          });

          aggregateToggleContainer.append(aggregateToggleMessage, aggregateToggleButton);
          statusElement.insertAdjacentElement("afterend", aggregateToggleContainer);
        }
      }
      if (aggregateToggleContainer) {
        aggregateToggleContainer.hidden = !hideAggregateOnlyRowsByDefault;
      }
      updateAggregateToggleUI();
    }

    function updateAggregateToggleUI() {
      if (!aggregateToggleButton || !aggregateToggleMessage) {
        return;
      }
      aggregateToggleButton.textContent = showAggregateRows
        ? "Nascondi risultati aggregati"
        : "Mostra anche risultati aggregati";
      aggregateToggleMessage.textContent = showAggregateRows
        ? "Sono mostrati anche i risultati aggregati."
        : "Alcuni film sono disponibili solo come aggregato MYmovies.";
      aggregateToggleButton.hidden = !hideAggregateOnlyRowsByDefault;
      aggregateToggleMessage.hidden = !hideAggregateOnlyRowsByDefault;
    }

    function resetAggregateFallbackUi() {
      hideAggregateOnlyRowsByDefault = false;
      showAggregateRows = true;
      if (aggregateToggleContainer) {
        aggregateToggleContainer.hidden = true;
      }
      if (aggregateToggleButton) {
        aggregateToggleButton.textContent = "Mostra anche risultati aggregati";
        aggregateToggleButton.hidden = true;
      }
      if (aggregateToggleMessage) {
        aggregateToggleMessage.textContent = "";
        aggregateToggleMessage.hidden = true;
      }
    }

    function formatUpdatedAt(value) {
      if (!value) {
        return "data non disponibile";
      }
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) {
        return String(value);
      }
      return date.toLocaleString("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    function renderApiRanking(payload) {
      const movies = Array.isArray(payload.movies) ? payload.movies : [];
      const city = payload.city || activeCity || DEFAULT_CITY;
      const cityLabel = payload.city_label || cityLabels[city] || city;
      const source = payload.metadata?.source || "api";
      const scope = String(payload.metadata?.scope || "city");
      hasApiRankingData = true;
      isUnavailableRankingView = false;
      document.title = `Classifica film - ${cityLabel}`;
      titleElement.textContent = `Classifica film - ${cityLabel}`;
      subtitleElement.textContent = payload.subtitle || `Guida alla programmazione dei film in uscita nelle sale cinematografiche di ${cityLabel}.`;
      updatedElement.textContent = `Aggiornata il ${formatUpdatedAt(payload.updated_at)} - ${movies.length} film`;
      const sorted = sortedMovies(movies);
      resetRowExpansions();
      tbody.innerHTML = sorted.map(movieRow).join("");
      tagDefaultRankOrder();
      const hideAggregates = shouldHideAggregateOnlyRows(sorted, payload.metadata || {}, scope);
      hideAggregateOnlyRowsByDefault = hideAggregates;
      showAggregateRows = false;
      if (hideAggregates) {
        ensureAggregateToggleUI();
      } else if (aggregateToggleContainer) {
        aggregateToggleContainer.hidden = true;
      }
      searchInput.value = "";
      activeCity = city;
      citySelect.value = city;
      syncDistanceControlValues();
      resetSortState();
      updateFilter();
      const scopeLabel = scope === "province" ? "provincia" : "citt\u00e0";
      let statusMessage = `source: ${source} | Ambito: ${scopeLabel}`;
      const cinemaCount = Number(payload?.metadata?.cinema_count);
      if (scope === "city" && cinemaCount === 0 && hasOnlyAggregateCinemaGroups(movies)) {
        statusMessage += " | Per questa localit\u00e0 sono disponibili solo risultati aggregati. Prova a includere i cinema della provincia.";
      }
      setStatus(statusMessage, "ok");
      updateDistanceOriginInfo(payload, city);
    }

    function restoreStaticFallback(message, kind = "warn") {
      hasApiRankingData = false;
      isUnavailableRankingView = false;
      resetAggregateFallbackUi();
      document.title = staticSnapshot.title;
      titleElement.textContent = staticSnapshot.title;
      subtitleElement.textContent = staticSnapshot.subtitle;
      updatedElement.textContent = staticSnapshot.updated;
      resetRowExpansions();
      tbody.innerHTML = staticSnapshot.rowsHtml;
      tagDefaultRankOrder();
      searchInput.value = "";
      activeCity = staticSnapshot.city;
      citySelect.value = staticSnapshot.city;
      if (cityFilter) {
        cityFilter.value = cityLabels[staticSnapshot.city] || staticSnapshot.city;
      }
      loadDistanceStateForCity(staticSnapshot.city, { clearInfo: true });
      resetSortState();
      updateFilter();
      setDistanceOriginInfo("");
      setStatus(message, kind);
    }

    function renderUnavailableRanking(city, cityLabel, message) {
      hasApiRankingData = true;
      isUnavailableRankingView = true;
      resetAggregateFallbackUi();
      document.title = `Classifica film - ${cityLabel}`;
      titleElement.textContent = `Classifica film - ${cityLabel}`;
      subtitleElement.textContent = message;
      updatedElement.textContent = "Classifica non disponibile - 0 film";
      resetRowExpansions();
      lastVisibleFilmAnchor = null;
      tbody.innerHTML = "";
      searchInput.value = "";
      activeCity = city;
      citySelect.value = city;
      if (cityFilter) {
        cityFilter.value = cityLabel;
      }
      loadDistanceStateForCity(city, { clearInfo: true });
      clearUnavailableRankingFilters(city);
      resetSortState();
      updateFilter();
      setDistanceOriginInfo("");
      setStatus(`${message} (${cityLabel})`, "warn");
    }

    async function loadCity(city) {
      const requestId = ++loadCityRequestId;
      const cityLabel = cityLabels[city] || city;
      pendingCity = city;
      loadDistanceStateForCity(city, { clearInfo: true });
      citySelect.disabled = true;
      updateOriginButtons();
      setStatus(`Aggiornamento ${cityLabel}...`, "");
      try {
        const { response, legacyFallback } = await rankingApiRequest(city);
        if (requestId !== loadCityRequestId) {
          return;
        }
        legacyRankingWithoutOrigin = legacyFallback;
        if (response.status === 429) {
          citySelect.value = activeCity;
          loadDistanceStateForCity(activeCity, { clearInfo: true });
          updateFilter();
          setStatus("Hai raggiunto il limite di aggiornamenti live. Riprova pi\u00f9 tardi.", "error");
          return;
        }
        if (response.status === 400) {
          try {
            const errorPayload = await response.json();
            if (requestId !== loadCityRequestId) {
              return;
            }
            const errorDetail = errorPayload.detail || errorPayload;
            const originMessage = geocodingOriginErrorMessage(errorDetail);
            if (originMessage) {
              citySelect.value = activeCity;
              loadDistanceStateForCity(activeCity, { clearInfo: true });
              updateFilter();
              setDistanceOriginInfo(originMessage, "warn");
              setStatus(originMessage, "warn");
              return;
            }
            if (errorDetail.error_code === "ranking_not_available") {
              renderUnavailableRanking(city, cityLabel, RANKING_UNAVAILABLE_MESSAGE);
              return;
            }
          } catch (parseError) {
            // Continue to generic error handling below.
          }
        }
        if (!response.ok) {
          throw new Error(`API response ${response.status}`);
        }
        const payload = await response.json();
        if (requestId !== loadCityRequestId) {
          return;
        }
        renderApiRanking(payload);
      } catch (error) {
        if (requestId !== loadCityRequestId) {
          return;
        }
        restoreStaticFallback("API non raggiungibile. Mantengo i dati statici disponibili.", "warn");
      } finally {
        if (requestId === loadCityRequestId) {
          pendingCity = null;
          citySelect.disabled = false;
          updateOriginButtons();
        }
      }
    }

    // 7. Event listeners and initialization
    for (const button of sortButtons) {
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        sortBy(Number(button.dataset.column), button.dataset.sortType);
      });
    }

    searchInput.addEventListener("input", updateFilter);
    searchInput.addEventListener("search", updateFilter);
    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        updateFilter();
      }
    });

    showtimeStart?.addEventListener("change", updateFilter);
    showtimeEnd?.addEventListener("change", updateFilter);
    showtimeReset?.addEventListener("click", () => {
      if (showtimeStart) showtimeStart.value = "";
      if (showtimeEnd) showtimeEnd.value = "";
      updateFilter();
    });

    ensureDistanceControls();
    if (originInput) {
      originInput.addEventListener("input", updateOriginButtons);
      originInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          applyUserOrigin();
        }
      });
    }
    originApplyButton?.addEventListener("click", applyUserOrigin);
    originRemoveButton?.addEventListener("click", removeUserOrigin);
    onlyDistanceCheckbox?.addEventListener("change", () => updateDistanceToggleState("with"));
    onlyWithoutDistanceCheckbox?.addEventListener("change", () => updateDistanceToggleState("without"));
    sortDistanceCheckbox?.addEventListener("change", () => updateDistanceToggleState());
    onlyWithAddressCheckbox?.addEventListener("change", () => updateDistanceToggleState("address-with"));
    onlyWithoutAddressCheckbox?.addEventListener("change", () => updateDistanceToggleState("address-without"));
    showAddressCheckbox?.addEventListener("change", () => updateDistanceToggleState());
    includeProvinceCheckbox?.addEventListener("change", () => updateDistanceToggleState("scope"));
    syncDistanceControlValues();

    if (typeof window.addEventListener === "function") {
      window.addEventListener("resize", () => {
        handleViewportLayoutChange();
      });
      window.addEventListener("scroll", () => {
        updateStickyShadow();
        syncFloatingHeader();
        updateVisibleFilmAnchor();
      }, { passive: true });
    }

    if (hasEnhancedUi()) {
      lastMobileCardLayout = isMobileCardLayout();
      bindMediaQueryListeners();
      ensureMobileSortOptions();
      if (cityFilter && !cityFilter.value) {
        cityFilter.value = cityLabels[activeCity] || "Roma";
      }
      for (const button of modeButtons) {
        button.addEventListener("click", () => {
          setViewMode(button.dataset.mode);
        });
      }
      if (toggleExpandAllButton && toggleExpandAllButton.id === "toggle-expand-all") {
        toggleExpandAllButton.addEventListener("click", () => {
          if (isMobileFullCardsActive()) {
            fullMobileAllCollapsed = expandAllEffectiveExpanded;
            expandedCinemaKeys.clear();
            collapsedCinemaKeys.clear();
          } else {
            allRowsExpanded = !expandAllEffectiveExpanded;
            clearSectionExpansionSets();
          }
          updateFilter();
        });
      }
      if (advancedFiltersToggle && advancedFiltersToggle.id === "advanced-filters-toggle" && advancedFiltersPanel) {
        advancedFiltersToggle.addEventListener("click", () => {
          const nextOpen = advancedFiltersPanel.hidden;
          advancedFiltersPanel.hidden = !nextOpen;
          if (stickyControls?.dataset) {
            stickyControls.dataset.mobileControlsOpen = nextOpen ? "true" : "false";
          }
          advancedFiltersToggle.setAttribute("aria-expanded", nextOpen ? "true" : "false");
          syncStickyMetrics();
          updateStickyShadow();
          syncFloatingHeader();
        });
      }
      const handleDelegatedSortClick = (event) => {
        const button = event.target?.closest?.("button[data-column]");
        if (!button) return;
        sortBy(Number(button.dataset.column), button.dataset.sortType || CANONICAL_COLUMNS[Number(button.dataset.column)]?.sortType || "text");
      };
      groupedThead?.addEventListener("click", handleDelegatedSortClick);
      floatingTheadContent?.addEventListener("click", handleDelegatedSortClick);
      document.addEventListener("keydown", () => {
        lastGroupedPointerType = "keyboard";
        lastGroupedPointerAt = Date.now();
      });
      groupedTbody?.addEventListener("pointerdown", (event) => {
        lastGroupedPointerType = String(event?.pointerType || "");
        lastGroupedPointerAt = Date.now();
      });
      groupedTbody?.addEventListener("touchstart", () => {
        lastGroupedPointerType = "touch";
        lastGroupedPointerAt = Date.now();
      }, { passive: true });
      groupedTbody?.addEventListener("click", (event) => {
        const button = event.target?.closest?.("button[data-action]");
        if (!button) return;
        const action = button.dataset.action;
        const rowKey = button.dataset.rowKey;
        const active = document.activeElement;
        const hadFocus = Boolean(
          active && (active === button || (typeof button.contains === "function" && button.contains(active)))
        );
        const eventPointerType = String(event?.pointerType || "");
        const recentPointerType = Date.now() - lastGroupedPointerAt < 1000 ? lastGroupedPointerType : "";
        const isTouchInteraction =
          eventPointerType === "touch" ||
          (eventPointerType === "" && event?.detail !== 0 && recentPointerType === "touch");
        const captureAction = () => {
          pendingGroupedAction = buildGroupedButtonState(button, { restoreFocus: hadFocus && !isTouchInteraction });
        };
        if (action === "toggle-cinemas" && rowKey) {
          captureAction();
          const defaultCinemaExpanded = isMobileFullCardsActive() ? !fullMobileAllCollapsed : allRowsExpanded;
          toggleSectionExpanded(rowKey, expandedCinemaKeys, collapsedCinemaKeys, defaultCinemaExpanded);
          updateFilter();
        } else if (action === "toggle-details" && rowKey) {
          captureAction();
          toggleSectionExpanded(rowKey, expandedDetailsKeys, collapsedDetailsKeys);
          updateFilter();
        } else if (action === "toggle-plot" && rowKey) {
          captureAction();
          toggleSectionExpanded(rowKey, expandedPlotKeys, collapsedPlotKeys);
          updateFilter();
        } else if (action === "toggle-cast" && rowKey) {
          captureAction();
          toggleSectionExpanded(rowKey, expandedCastKeys, collapsedCastKeys);
          updateFilter();
        } else if (action === "toggle-showtimes") {
          const key = button.dataset.key;
          if (!key) return;
          captureAction();
          toggleSectionExpanded(key, expandedShowtimeKeys, collapsedShowtimeKeys);
          updateFilter();
        }
      });
      activeChipsContainer?.addEventListener("click", (event) => {
        const button = event.target?.closest?.("button[data-clear-chip]");
        if (!button) return;
        const key = button.dataset.clearChip;
        const city = distanceStateCity();
        if (key === "search") {
          if (searchInput) searchInput.value = "";
          updateFilter();
        } else if (key === "showtimes") {
          if (showtimeStart) showtimeStart.value = "";
          if (showtimeEnd) showtimeEnd.value = "";
          updateFilter();
        } else if (key === "origin") {
          removeUserOrigin();
        } else if (key === "sort-dist") {
          if (sortDistanceCheckbox) sortDistanceCheckbox.checked = false;
          updateDistanceToggleState();
        } else if (key === "with-dist") {
          if (onlyDistanceCheckbox) onlyDistanceCheckbox.checked = false;
          updateDistanceToggleState("with");
        } else if (key === "without-dist") {
          if (onlyWithoutDistanceCheckbox) onlyWithoutDistanceCheckbox.checked = false;
          updateDistanceToggleState("without");
        } else if (key === "show-addr") {
          if (showAddressCheckbox) showAddressCheckbox.checked = false;
          updateDistanceToggleState();
        } else if (key === "with-addr") {
          if (onlyWithAddressCheckbox) onlyWithAddressCheckbox.checked = false;
          updateDistanceToggleState("address-with");
        } else if (key === "without-addr") {
          if (onlyWithoutAddressCheckbox) onlyWithoutAddressCheckbox.checked = false;
          updateDistanceToggleState("address-without");
        } else if (key === "province") {
          if (includeProvinceCheckbox) includeProvinceCheckbox.checked = false;
          writeStoredBoolean(INCLUDE_PROVINCE_STORAGE_KEY, false, city);
          updateDistanceToggleState("scope");
        } else if (key === "sort") {
          restoreDefaultRankOrder();
          updateFilter();
        }
      });
      resetAllFiltersButton?.addEventListener("click", clearAllUserFilters);
      emptyResetButton?.addEventListener("click", clearAllUserFilters);
      mobileSortSelect?.addEventListener("change", () => {
        const val = String(mobileSortSelect.value || "").trim();
        if (!val) {
          restoreDefaultRankOrder();
          updateFilter();
          return;
        }
        const [colStr, explicitDir] = val.split(":");
        const colIndex = Number(colStr);
        const colDef = CANONICAL_COLUMNS[colIndex];
        if (!colDef) return;
        const direction =
          explicitDir === "ascending" || explicitDir === "descending"
            ? explicitDir
            : colDef.defaultDirection || "ascending";
        sortBy(colIndex, colDef.sortType, direction);
      });
      if (mobileSortDirectionButton && mobileSortDirectionButton.id === "mobile-sort-direction") {
        mobileSortDirectionButton.addEventListener("click", () => {
          if (sortState.column === null) {
            return;
          }
          const colDef = CANONICAL_COLUMNS[sortState.column];
          if (!colDef) {
            return;
          }
          const nextDirection = sortState.direction === "ascending" ? "descending" : "ascending";
          sortBy(colDef.index, colDef.sortType, nextDirection);
        });
      }
      tableWrap?.addEventListener("scroll", syncFloatingHeader, { passive: true });
      if (typeof ResizeObserver === "function") {
        const observer = new ResizeObserver(() => {
          syncStickyMetrics();
          syncFloatingHeader();
        });
        if (stickyControls && stickyControls.id === "sticky-controls") observer.observe(stickyControls);
        if (tableWrap && tableWrap.id === "table-wrap") observer.observe(tableWrap);
      }
    }

    citySelect.addEventListener("change", () => {
      const selectedCity = citySelect.value || DEFAULT_CITY;
      if (selectedCity !== activeCity && selectedCity !== pendingCity) {
        loadCity(selectedCity);
      }
    });

    if (cityFilter) {
      cityFilter.addEventListener("focus", () => {
        openCityResults();
        const currentLabel = cityLabels[activeCity] || "";
        const initialQuery = currentLabel && cityFilter.value.trim().toLocaleLowerCase("it-IT") === currentLabel.toLocaleLowerCase("it-IT")
          ? ""
          : cityFilter.value;
        renderCityResults(initialQuery);
      });
      cityFilter.addEventListener("input", (event) => {
        renderCityResults(event.target.value);
        if (!isCityListOpen) openCityResults();
      });
      cityFilter.addEventListener("keydown", (event) => {
        if (!isCityListOpen && event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        if (event.key === "Enter") {
          event.preventDefault();
          if (highlightedCityIndex >= 0 && visibleCityOptions[highlightedCityIndex]) {
            selectCity(visibleCityOptions[highlightedCityIndex]);
          } else {
            selectBestFilteredCity();
          }
        } else if (event.key === "ArrowDown") {
          event.preventDefault();
          if (!isCityListOpen) openCityResults();
          const resultItems = comboboxResultsContainer.querySelectorAll("[role='option'][data-city]");
          if (resultItems.length) {
            highlightCityResult((highlightedCityIndex + 1) % resultItems.length);
          }
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          if (!isCityListOpen) openCityResults();
          const resultItems = comboboxResultsContainer.querySelectorAll("[role='option'][data-city]");
          if (resultItems.length) {
            highlightCityResult(highlightedCityIndex <= 0 ? resultItems.length - 1 : highlightedCityIndex - 1);
          }
        } else if (event.key === "Escape") {
          event.preventDefault();
          closeCityResults();
        }
      });
    }

    document.addEventListener("click", (event) => {
      if (cityFilter && comboboxResultsContainer && !cityFilter.contains(event.target) && !comboboxResultsContainer.contains(event.target)) {
        closeCityResults();
      }
    });

    tagDefaultRankOrder();
    loadApiVersion();
    loadCityCatalog();
    if (storedUserOrigin || needsApiRankingDataForAddressOptions()) {
      loadCity(activeCity || DEFAULT_CITY);
    } else {
      updateFilter();
    }

/*
 * CFR_LIVE_UI_CLEANUP_PATCH
 * Defensive cleanup for live-rendered pages:
 * - hides stale static empty state when live movies are present;
 * - avoids duplicated origin-not-found messages;
 * - normalizes known city display names such as L'Aquila.
 */
(() => {
  const ORIGIN_NOT_FOUND_TEXT = "Indirizzo di partenza non trovato.";
  const EMPTY_STATE_TEXT = "Non sono presenti film in programmazione.";

  function normalizeText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function safeSetTimeout(callback, delay = 0) {
    const timer =
      window && typeof window.setTimeout === "function"
        ? window.setTimeout.bind(window)
        : typeof setTimeout === "function"
          ? setTimeout
          : null;

    if (timer) {
      return timer(callback, delay);
    }

    callback();
    return null;
  }

  function hasPositiveMovieCount() {
    const bodyText = normalizeText(document.body ? document.body.textContent : "");
    if (/\b[1-9]\d*\s+di\s+[1-9]\d*\s+film\b/i.test(bodyText)) {
      return true;
    }
    if (/-\s*[1-9]\d*\s+film\b/i.test(bodyText)) {
      return true;
    }
    return Array.from(document.querySelectorAll("tbody tr")).some((row) => {
      return normalizeText(row.textContent);
    });
  }

  function fixCityDisplayName() {
    document.querySelectorAll("h1").forEach((heading) => {
      const current = heading.textContent || "";
      const fixed = current.replace(/Classifica film\s*-\s*Laquila\b/i, "Classifica film - L'Aquila");
      if (fixed !== current) {
        heading.textContent = fixed;
      }
    });

    if (document.title) {
      document.title = document.title.replace(/Classifica film\s*-\s*Laquila\b/i, "Classifica film - L'Aquila");
    }
  }

  function hideStaleEmptyState() {
    if (!hasPositiveMovieCount()) {
      return;
    }

    document.querySelectorAll("p, div, span").forEach((element) => {
      if (normalizeText(element.textContent) === EMPTY_STATE_TEXT) {
        element.hidden = true;
        element.style.display = "none";
        element.dataset.cfrHiddenEmptyState = "true";
      }
    });
  }

  function dedupeOriginNotFoundMessages() {
    const messages = Array.from(document.querySelectorAll("p, div, span")).filter((element) => {
      return normalizeText(element.textContent) === ORIGIN_NOT_FOUND_TEXT;
    });

    messages.forEach((element, index) => {
      if (index === 0) {
        if (element.dataset.cfrHiddenDuplicateOriginStatus === "true") {
          element.hidden = false;
          element.style.display = "";
          delete element.dataset.cfrHiddenDuplicateOriginStatus;
        }
        return;
      }

      element.hidden = true;
      element.style.display = "none";
      element.dataset.cfrHiddenDuplicateOriginStatus = "true";
    });
  }

  function cleanupLiveUiState() {
    if (!document.body) {
      return;
    }
    fixCityDisplayName();
    hideStaleEmptyState();
    dedupeOriginNotFoundMessages();
  }

  let scheduled = false;

  function scheduleCleanup() {
    if (scheduled) {
      return;
    }
    scheduled = true;
    safeSetTimeout(() => {
      scheduled = false;
      cleanupLiveUiState();
    }, 0);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scheduleCleanup);
  } else {
    scheduleCleanup();
  }

  safeSetTimeout(scheduleCleanup, 250);
  safeSetTimeout(scheduleCleanup, 1000);
  safeSetTimeout(scheduleCleanup, 2500);

  if (typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver(scheduleCleanup);
    const observeWhenReady = () => {
      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
      }
    };

    if (document.body) {
      observeWhenReady();
    } else {
      document.addEventListener("DOMContentLoaded", observeWhenReady, { once: true });
    }
  }
})();
