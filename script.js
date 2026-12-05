import L from 'leaflet';

const appDrawerView = document.getElementById('app-drawer-view');
const appDrawerOpener = document.getElementById('app-drawer-opener');
const timeElement = document.getElementById('time');
const backButton = document.getElementById('back-button');
const homeButton = document.getElementById('home-button');
const recentsButton = document.getElementById('recents-button');
const mapView = document.getElementById('map-view');
const leafletMapContainer = document.getElementById('leaflet-map');
const calendarView = document.getElementById('calendar-view'); // Calendar view ref
const recentsView = document.getElementById('recents-view'); // New reference
const googleWidget = document.getElementById('google-widget'); // NEW
const browserView = document.getElementById('browser-view'); // NEW
const browserIframe = document.getElementById('browser-iframe'); // NEW
const browserUrlInput = document.getElementById('browser-url'); // NEW
const browserBack = document.getElementById('browser-back'); // NEW
const browserForward = document.getElementById('browser-forward'); // NEW
const browserGo = document.getElementById('browser-go'); // NEW
const browserClose = document.getElementById('browser-close'); // NEW
const playStoreView = document.getElementById('playstore-view'); // NEW
const playStoreList = document.getElementById('playstore-list'); // NEW
const playStoreClose = document.getElementById('playstore-close'); // NEW
const downloadsView = document.getElementById('downloads-view'); // Downloads view reference
const downloadsList = document.getElementById('downloads-list'); // Downloads list container
const downloadsClear = document.getElementById('downloads-clear'); // Clear button
const downloadsClose = document.getElementById('downloads-close'); // Close button

let currentView = 'home'; // 'home', 'app_drawer', 'map', 'recents', 'browser'
let mapInstance = null;
let recentApps = []; // <- ADDED: track opened apps (most recent first)
let recentIdCounter = 1; // simple id generator for entries

const GENERIC_ICON = '/help_action_bar.png';

const APP_CONFIG = [
    { label: 'Calendar', img: '/019c18ba-cdf0-73c9-8b11-71e797259bf3.jpg', action: 'open_calendar' },
    { label: 'Settings', img: '/image-removebg-preview (7).png', action: 'open_settings' },
    { label: 'Gmail', img: GENERIC_ICON },
    { label: 'Photos', img: '/gallery_icon.png', action: 'open_photos' },
    { label: 'Maps', img: '/google_maps.png', action: 'open_map' },
    { label: 'Play Store', img: '/115-1156165_old-google-play-icon-png-transparent-png-removebg-preview.png', action: 'open_playstore' },
    { label: 'Music', img: GENERIC_ICON },
    { label: 'Downloads', img: '/icon03eac41d.png', action: 'open_downloads' },
    { label: 'Clock', img: '/019bcdb9-ab24-7000-938f-7404e8613c67.webp', action: 'open_timer' },
    { label: 'Calculator', img: GENERIC_ICON },
    { label: 'Browser', img: '/i-removebg-preview.png', action: 'open_browser_stub' },
    { label: 'Docs', img: GENERIC_ICON },
    { label: 'Camera', img: '/camera.png', action: 'open_camera' },
    { label: 'Phone', img: '/icon6fe1c4da.png', action: 'open_phone' },
    { label: 'Messaging', img: GENERIC_ICON },
    { label: 'NFC Tag', img: GENERIC_ICON }
];

const STORE_APPS = [
    {
        id: 'tetris',
        title: 'Tetris Classic',
        desc: 'Block puzzle arcade. Easy to pick up.',
        img: '/tetris.png',
        packageAction: 'open_tetris'
    },
    {
        id: 'snake',
        title: 'Snake Retro',
        desc: 'Simple snake game.',
        img: '/snake.png',
        packageAction: 'open_snake'
    },
    {
        id: '2048',
        title: '2048 Puzzle',
        desc: 'Combine tiles to reach 2048.',
        img: '/2048.png',
        packageAction: 'open_2048'
    }
];

// Helper to initialize Leaflet
function initializeMap() {
    if (mapInstance) return;

    // Ensure the container is visible and has dimension before initialization
    if (leafletMapContainer.offsetHeight === 0) {
        // If map initialization fails due to zero size, try again briefly
        setTimeout(initializeMap, 50);
        return;
    }

    // Create map with more permissive interaction settings for mobile & desktop
    mapInstance = L.map('leaflet-map', {
        center: [51.505, -0.09],
        zoom: 13,
        zoomControl: false,          // we'll add a custom-positioned zoom control
        scrollWheelZoom: true,
        doubleClickZoom: true,
        touchZoom: true,
        dragging: true,
        tap: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
    }).addTo(mapInstance);

    // Add standard zoom control in top-left (more conventional than default)
    L.control.zoom({ position: 'topleft' }).addTo(mapInstance);

    // Add a lightweight locate button for user convenience
    const locateControl = L.control({ position: 'topleft' });
    locateControl.onAdd = function () {
        const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control');
        container.style.background = '#fff';
        container.style.width = '34px';
        container.style.height = '34px';
        container.style.display = 'flex';
        container.style.alignItems = 'center';
        container.style.justifyContent = 'center';
        container.style.cursor = 'pointer';
        container.title = 'Locate (simulated)';
        container.innerHTML = '📍';
        L.DomEvent.on(container, 'click', (ev) => {
            ev.stopPropagation();
            // Try browser geolocation; on failure fallback to center
            if (navigator.geolocation) {
                container.innerHTML = '⏳';
                navigator.geolocation.getCurrentPosition((pos) => {
                    const lat = pos.coords.latitude;
                    const lon = pos.coords.longitude;
                    if (mapInstance._searchMarker) {
                        mapInstance._searchMarker.setLatLng([lat, lon]).setPopupContent('You (approx)').openPopup();
                    } else {
                        mapInstance._searchMarker = L.marker([lat, lon], { draggable: true }).addTo(mapInstance)
                            .bindPopup('You (approx)').openPopup();
                    }
                    mapInstance.setView([lat, lon], 15, { animate: true });
                    container.innerHTML = '📍';
                }, (err) => {
                    // fallback simulated location nudge
                    const c = mapInstance.getCenter();
                    mapInstance.setView([c.lat + 0.002, c.lng + 0.002], mapInstance.getZoom(), { animate: true });
                    container.innerHTML = '📍';
                }, { timeout: 5000 });
            } else {
                // simulate small pan if geolocation unavailable
                const c = mapInstance.getCenter();
                mapInstance.setView([c.lat + 0.002, c.lng + 0.002], mapInstance.getZoom(), { animate: true });
            }
        });
        return container;
    };
    locateControl.addTo(mapInstance);

    // marker used for search results (single draggable marker)
    mapInstance._searchMarker = L.marker([51.5, -0.09], { draggable: true }).addTo(mapInstance)
        .bindPopup('Simulated Location');

    mapInstance.on('click', (e) => {
        // clicking map will move marker and open popup
        if (mapInstance._searchMarker) {
            mapInstance._searchMarker.setLatLng(e.latlng).openPopup();
            mapInstance._searchMarker.setPopupContent(`Lat: ${e.latlng.lat.toFixed(5)}, Lon: ${e.latlng.lng.toFixed(5)}`);
        }
    });

    // when marker dragged, update popup content
    if (mapInstance._searchMarker) {
        mapInstance._searchMarker.on('dragend', (ev) => {
            const pos = ev.target.getLatLng();
            ev.target.setPopupContent(`Lat: ${pos.lat.toFixed(5)}, Lon: ${pos.lng.toFixed(5)}`);
            ev.target.openPopup();
        });
    }

    // Improve touch/gesture responsiveness inside the iframe-like view:
    // Prevent the parent from intercepting gestures when interacting with the map container.
    leafletMapContainer.style.touchAction = 'pan-x pan-y';

    console.log("Map Initialized (improved controls).");

    // wire up search UI if present
    setTimeout(() => {
        setupMapSearch();
    }, 40);

    // Ensure map responds properly to container resizes
    // debounce to avoid thrash on rapid resizes
    let _resizeTimer = null;
    const onResize = () => {
        if (!mapInstance) return;
        clearTimeout(_resizeTimer);
        _resizeTimer = setTimeout(() => {
            try { mapInstance.invalidateSize({ animate: false }); } catch (e) {}
        }, 120);
    };
    window.addEventListener('resize', onResize);
    // store listener so we can remove it when destroying map
    mapInstance._hostResizeHandler = onResize;
}

/* Map search helpers: uses Nominatim (OpenStreetMap) public geocoding */
function geocodePlace(query) {
    if (!query || !query.trim()) return Promise.resolve(null);
    const encoded = encodeURIComponent(query.trim());
    // Nominatim search: JSON results, limit to 6
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encoded}&limit=6&addressdetails=1`;
    return fetch(url, { headers: { 'Accept': 'application/json' } })
        .then(resp => resp.json())
        .then(results => {
            if (!results || !results.length) return null;
            return results; // return array of match objects
        })
        .catch(() => null);
}

function setupMapSearch() {
    const input = document.getElementById('map-search-input');
    const btn = document.getElementById('map-search-btn');
    if (!mapInstance || !input || !btn) return;

    let lastResults = null;

    function applyResult(place) {
        try {
            const lat = parseFloat(place.lat);
            const lon = parseFloat(place.lon);
            if (Number.isFinite(lat) && Number.isFinite(lon)) {
                mapInstance.setView([lat, lon], Math.max(12, Math.min(17, parseInt(place.zoom || 14, 10) || 14)));
                if (mapInstance._searchMarker) {
                    mapInstance._searchMarker.setLatLng([lat, lon]).setPopupContent(place.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`).openPopup();
                } else {
                    mapInstance._searchMarker = L.marker([lat, lon], { draggable: true }).addTo(mapInstance)
                        .bindPopup(place.display_name || `${lat.toFixed(5)}, ${lon.toFixed(5)}`)
                        .openPopup();
                }
            }
        } catch (e) { /* ignore */ }
    }

    function showResultsMenu(results) {
        // remove any existing menu
        let existing = document.getElementById('map-search-results');
        if (existing) existing.remove();
        if (!results || !results.length) {
            // show brief no-results toast by changing placeholder
            input.placeholder = 'No results';
            setTimeout(() => input.placeholder = 'Search place or address', 1200);
            return;
        }
        const menu = document.createElement('div');
        menu.id = 'map-search-results';
        menu.style.position = 'absolute';
        menu.style.left = input.getBoundingClientRect().left + 'px';
        // position within map-view coordinates
        const parentRect = leafletMapContainer.getBoundingClientRect();
        menu.style.top = (parentRect.top + 56) + 'px';
        menu.style.width = Math.max(220, input.getBoundingClientRect().width) + 'px';
        menu.style.maxHeight = '220px';
        menu.style.overflow = 'auto';
        menu.style.background = '#fff';
        menu.style.color = '#111';
        menu.style.border = '1px solid rgba(0,0,0,0.08)';
        menu.style.borderRadius = '8px';
        menu.style.zIndex = 1001;
        menu.style.boxShadow = '0 8px 24px rgba(0,0,0,0.18)';
        results.forEach((r, idx) => {
            const it = document.createElement('div');
            it.style.padding = '8px 10px';
            it.style.borderBottom = idx < results.length - 1 ? '1px solid rgba(0,0,0,0.04)' : 'none';
            it.style.cursor = 'pointer';
            it.style.fontSize = '13px';
            it.textContent = r.display_name;
            it.addEventListener('click', () => {
                applyResult(r);
                menu.remove();
            });
            menu.appendChild(it);
        });
        document.body.appendChild(menu);

        // click elsewhere closes menu
        function onDocClick(ev) {
            if (!menu.contains(ev.target) && ev.target !== input && ev.target !== btn) {
                menu.remove();
                document.removeEventListener('pointerdown', onDocClick);
            }
        }
        document.addEventListener('pointerdown', onDocClick);
    }

    btn.addEventListener('click', (ev) => {
        const q = input.value.trim();
        if (!q) return;
        btn.disabled = true;
        btn.textContent = 'Searching...';
        geocodePlace(q).then(results => {
            lastResults = results;
            btn.disabled = false;
            btn.textContent = 'Search';
            if (!results) {
                input.placeholder = 'No results';
                setTimeout(()=> input.placeholder='Search place or address', 1200);
                return;
            }
            // apply first result immediately
            applyResult(results[0]);
            // show selectable list for alternatives
            showResultsMenu(results);
        }).catch(() => {
            btn.disabled = false;
            btn.textContent = 'Search';
        });
    });

    input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
            ev.preventDefault();
            btn.click();
        }
    });
}

// Ensure we don't duplicate installed apps by checking APP_CONFIG labels
function isInstalled(storeApp) {
    return APP_CONFIG.some(a => a.label.toLowerCase() === storeApp.title.toLowerCase());
}

function renderPlayStore() {
    if (!playStoreList) return;
    playStoreList.innerHTML = '';
    STORE_APPS.forEach(app => {
        const card = document.createElement('div');
        card.style.display = 'flex';
        card.style.gap = '12px';
        card.style.padding = '10px';
        card.style.background = '#fff';
        card.style.borderRadius = '8px';
        card.style.alignItems = 'center';
        card.style.marginBottom = '10px';
        card.style.boxShadow = '0 2px 6px rgba(0,0,0,0.06)';

        const img = document.createElement('img');
        img.src = app.img;
        img.alt = app.title;
        img.style.width = '64px';
        img.style.height = '64px';
        img.style.objectFit = 'contain';
        img.draggable = false;

        const meta = document.createElement('div');
        meta.style.flex = '1';
        const title = document.createElement('div');
        title.textContent = app.title;
        title.style.fontWeight = '600';
        const desc = document.createElement('div');
        desc.textContent = app.desc;
        desc.style.opacity = '0.8';
        desc.style.fontSize = '13px';
        meta.appendChild(title);
        meta.appendChild(desc);

        const actionWrap = document.createElement('div');
        actionWrap.style.display = 'flex';
        actionWrap.style.flexDirection = 'column';
        actionWrap.style.gap = '8px';
        const installBtn = document.createElement('button');
        installBtn.className = 'browser-btn store-status' + (isInstalled(app) ? ' installed' : '');
        installBtn.style.padding = '8px 12px';
        installBtn.style.borderRadius = '6px';
        installBtn.style.background = isInstalled(app) ? 'rgba(0,0,0,0.06)' : '#1a73e8';
        installBtn.style.color = isInstalled(app) ? '#111' : '#fff';
        installBtn.textContent = isInstalled(app) ? 'Play' : 'Install';
        installBtn.addEventListener('click', () => {
            if (isInstalled(app)) {
                // Play directly if installed
                recordRecentApp({ label: app.title, img: app.img, action: app.packageAction });
                handleAppAction(app.packageAction);
                renderRecents();
            } else {
                // Install flow: add to APP_CONFIG and re-render apps
                installFromStore(app);
                installBtn.textContent = 'Play';
                installBtn.classList.add('installed');
                installBtn.style.background = 'rgba(0,0,0,0.06)';
                installBtn.style.color = '#111';
            }
        });

        actionWrap.appendChild(installBtn);

        card.appendChild(img);
        card.appendChild(meta);
        card.appendChild(actionWrap);
        playStoreList.appendChild(card);
    });
}

function installFromStore(storeApp) {
    // Avoid duplicates: check by title
    const exists = APP_CONFIG.some(a => a.label.toLowerCase() === storeApp.title.toLowerCase());
    if (exists) return;
    const newApp = {
        label: storeApp.title,
        img: storeApp.img,
        action: storeApp.packageAction
    };
    // Add to APP_CONFIG and re-render app grid
    APP_CONFIG.push(newApp);
    renderApps();
}

// Helper to handle app actions, including playing installed games
function handleAppAction(action) {
    if (action === 'open_map') {
        // record into recents and mark active
        recordRecentApp({ label: 'Maps', img: '/google_maps.png', action: 'open_map' });
        switchView('map');
        initializeMap();
    } else if (action === 'open_browser_stub') {
        // Open the full in-app browser view
        recordRecentApp({ label: 'Browser', img: '/i-removebg-preview.png', action: 'open_browser_stub' });
        openInAppBrowser('https://example.com');
    } else if (action === 'open_photos') {
        // Photos app: open lightweight internal gallery via the in-app browser iframe
        recordRecentApp({ label: 'Photos', img: '/gallery_icon.png', action: 'open_photos' });
        openPhotos();
    } else if (action === 'open_downloads') {
        // Open Downloads app (records simulated downloads)
        recordRecentApp({ label: 'Downloads', img: '/icon03eac41d.png', action: 'open_downloads' });
        openDownloads();
    } else if (action === 'open_playstore') {
        // Open internal Play Store UI instead of external web page
        recordRecentApp({ label: 'Play Store', img: '/115-1156165_old-google-play-icon-png-transparent-png-removebg-preview.png', action: 'open_playstore' });
        openInternalPlayStore();
    } else if (action === 'open_settings') {
        // Open internal Settings app
        recordRecentApp({ label: 'Settings', img: '/image-removebg-preview (7).png', action: 'open_settings' });
        openSettings();
    } else if (action === 'open_camera') {
        // Camera app: request camera permission and open live camera view
        recordRecentApp({ label: 'Camera', img: '/camera.png', action: 'open_camera' });
        openCameraApp();
    } else if (action === 'open_phone') {
        // Phone app: record to recents and open the dialer UI
        recordRecentApp({ label: 'Phone', img: '/icon6fe1c4da.png', action: 'open_phone' });
        openPhoneApp();
    } else if (action === 'open_calendar') {
        // Calendar app
        recordRecentApp({ label: 'Calendar', img: '/019c18ba-cdf0-73c9-8b11-71e797259bf3.jpg', action: 'open_calendar' });
        openCalendarApp();
    } else if (action === 'open_timer') {
        // Clock -> Timer app
        recordRecentApp({ label: 'Clock', img: '/019bcdb9-ab24-7000-938f-7404e8613c67.webp', action: 'open_timer' });
        openTimerApp();
    } else if (action === 'power') {
        // Simulated power option: show boot animation and "restart" (reboot back to home)
        restartSystem();
    } else if (action === 'open_tetris' || action === 'open_snake' || action === 'open_2048') {
        // Simple play stub: record recent and show a lightweight in-app playable game
        const gameLabel = action.replace('open_', '').replace(/_/g, ' ');
        recordRecentApp({ label: capitalize(gameLabel), img: GENERIC_ICON, action });
        openGameStub(action);
    } else {
        // Generic apps: record and open a full-screen stub (apps now cover the whole screen)
        const label = (action || '').replace('open_', '').replace(/_/g, ' ') || 'App';
        const img = GENERIC_ICON;
        recordRecentApp({ label: capitalize(label), img, action });
        // open a full-screen app stub using the browser view so the app occupies whole screen
        openAppStub(capitalize(label), img);
    }
    renderRecents(); // update recents UI whenever apps change
}

// Simulated restart: show boot animation and "restart" (reboot back to home)
function restartSystem() {
    const bootOverlay = document.getElementById('boot-screen');
    if (!bootOverlay) return;
    // Hide any open panels and views
    const panelLeft = document.getElementById('panel-left');
    const panelRight = document.getElementById('panel-right');
    if (panelLeft) panelLeft.classList.remove('open');
    if (panelRight) panelRight.classList.remove('open');
    // Show boot screen
    bootOverlay.style.display = 'flex';
    // temporarily hide UI behind boot
    try { document.getElementById('android-screen').style.visibility = 'hidden'; } catch(e){}
    // After 15s, hide boot and return to home
    setTimeout(() => {
        if (bootOverlay) bootOverlay.style.display = 'none';
        try { document.getElementById('android-screen').style.visibility = 'visible'; } catch(e){}
        // ensure home and UI are restored
        switchView('home');
    }, 15000);
}

function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
}

// NEW: record a recent app entry and mark it active
function recordRecentApp(appMeta) {
    // Demote any existing 'active' flags
    recentApps.forEach(a => a.active = false);

    // If same app label already exists, remove it so we can move it to top
    recentApps = recentApps.filter(a => a.label !== appMeta.label);

    const entry = {
        id: recentIdCounter++,
        label: appMeta.label,
        img: appMeta.img || GENERIC_ICON,
        action: appMeta.action || `open_${appMeta.label.toLowerCase().replace(/\s/g, '_')}`,
        active: true
    };

    // Add to front (most recent at top)
    recentApps.unshift(entry);

    // Keep recents reasonable size
    if (recentApps.length > 12) recentApps.pop();
}

/* NEW: render the Recents view list with close buttons, active state, and left-corner app icon */
function renderRecents() {
    // Clear
    recentsView.innerHTML = '';

    const container = document.createElement('div');
    container.className = 'recents-container';

    if (recentApps.length === 0) {
        const p = document.createElement('p');
        p.textContent = 'No recent apps';
        p.style.opacity = '0.8';
        p.style.padding = '12px';
        container.appendChild(p);
    } else {
        recentApps.forEach(entry => {
            const row = document.createElement('div');
            row.className = 'recents-row' + (entry.active ? ' active' : '');
            // expose id on DOM so closeRecentApp can animate the specific element
            row.dataset.recentId = entry.id;

            // clickable area that covers the banner
            const clickable = document.createElement('div');
            clickable.className = 'meta';
            clickable.style.cursor = 'pointer';
            clickable.addEventListener('click', () => {
                // mark active
                recentApps.forEach(a => a.active = false);
                const found = recentApps.find(a => a.id === entry.id);
                if (found) found.active = true;
                // perform associated action
                handleAppAction(entry.action);
                renderRecents();
            });

            // No explicit close button UI — closing is done by swiping up.

            // App icon placed at top-left (partially outside) and label placed at the bottom of the card.
            const thumb = document.createElement('img');
            thumb.className = 'recents-app-thumb';
            thumb.src = entry.img || GENERIC_ICON;
            thumb.alt = entry.label;
            thumb.draggable = false;
            thumb.style.zIndex = '2';

            const labelEl = document.createElement('div');
            labelEl.className = 'recents-label';
            labelEl.textContent = entry.label;

            // Arrange elements: clickable covers main content area, label at bottom, thumb sits top-left overlapping
            row.appendChild(clickable);
            row.appendChild(labelEl);
            row.appendChild(thumb);

            // Swipe-up to close support (pointer-based: works for touch, mouse, pen)
            (function() {
                let startY = null;
                let startX = null;
                let moved = false;
                let activePointerId = null;
                const threshold = 40; // px upward required to trigger close
                const tapSlop = 6;

                const onPointerDown = (ev) => {
                    // Only track primary pointers
                    if (activePointerId !== null) return;
                    activePointerId = ev.pointerId;
                    startY = ev.clientY;
                    startX = ev.clientX;
                    moved = false;
                    // capture pointer so we continue receiving events even if it leaves element
                    row.setPointerCapture(activePointerId);
                };

                const onPointerMove = (ev) => {
                    if (ev.pointerId !== activePointerId || startY === null) return;
                    const dy = ev.clientY - startY;
                    const dx = Math.abs(ev.clientX - startX);
                    if (Math.abs(dy) > tapSlop || dx > tapSlop) moved = true;
                };

                const finishPointer = (ev) => {
                    if (ev.pointerId !== activePointerId) return;
                    if (startY === null) {
                        activePointerId = null;
                        return;
                    }
                    const dy = ev.clientY - startY;
                    // upward swipe is negative dy
                    if (dy < -threshold) {
                        // close this recent with animation
                        closeRecentApp(entry.id, 'up');
                    } else if (dy > threshold) {
                        // downward swipe: also close
                        closeRecentApp(entry.id, 'down');
                    } else {
                        // if it was essentially a tap, let the clickable handler handle it
                        if (!moved) {
                            clickable.click();
                        }
                    }
                    // cleanup
                    try { row.releasePointerCapture(activePointerId); } catch (e) {}
                    startY = null;
                    startX = null;
                    moved = false;
                    activePointerId = null;
                };

                // Cancel handler (e.g., pointercancel)
                const cancelPointer = (ev) => {
                    if (ev.pointerId !== activePointerId) return;
                    try { row.releasePointerCapture(activePointerId); } catch (e) {}
                    startY = null;
                    startX = null;
                    moved = false;
                    activePointerId = null;
                };

                // Ensure pointer gestures (including vertical swipes) are delivered to the row reliably
                // Allow the script to capture movement events by not using passive listeners and by declaring touch-action.
                row.style.touchAction = 'none';
                row.addEventListener('pointerdown', onPointerDown, { passive: false });
                row.addEventListener('pointermove', onPointerMove, { passive: false });
                row.addEventListener('pointerup', finishPointer, { passive: false });
                row.addEventListener('pointercancel', cancelPointer, { passive: false });

                // improve mouse UX: show grab cursor
                row.style.cursor = 'grab';
            })();

            container.appendChild(row);
        });
    }

    recentsView.appendChild(container);
}

// NEW: close a recent by id with animation
function closeRecentApp(id, direction = 'up') {
    // Try to find the DOM row first so we can animate it
    const rowSelector = `[data-recent-id="${id}"]`;
    const rowEl = recentsView.querySelector(rowSelector);

    if (rowEl) {
        // Add the swipe-close class to animate out (support down direction)
        if (direction === 'down') {
            rowEl.classList.add('swipe-close-down');
        } else {
            rowEl.classList.add('swipe-close');
        }

        // After animation ends, remove the item from data and re-render
        const onEnd = (ev) => {
            // cleanup listener
            rowEl.removeEventListener('transitionend', onEnd);
            // remove from data
            const idx = recentApps.findIndex(a => a.id === id);
            if (idx !== -1) {
                const wasActive = recentApps[idx].active;
                recentApps.splice(idx, 1);
                if (wasActive && recentApps.length > 0) {
                    recentApps[0].active = true;
                }
            }
            renderRecents();
        };

        rowEl.addEventListener('transitionend', onEnd);

        // Fallback in case transitionend doesn't fire (reduced timeout to make UI feel snappier)
        setTimeout(() => {
            // If the element is still in the DOM, forcibly run end handler
            if (recentsView.contains(rowEl)) {
                try { rowEl.removeEventListener('transitionend', onEnd); } catch(e){}
                const idx = recentApps.findIndex(a => a.id === id);
                if (idx !== -1) {
                    const wasActive = recentApps[idx].active;
                    recentApps.splice(idx, 1);
                    if (wasActive) {
                        if (recentApps.length > 0) recentApps[0].active = true;
                    }
                }
                renderRecents();
            }
        }, 180);
    } else {
        // fallback: no DOM element found, remove immediately
        const idx = recentApps.findIndex(a => a.id === id);
        if (idx === -1) return;
        const wasActive = recentApps[idx].active;
        recentApps.splice(idx, 1);

        if (wasActive) {
            if (recentApps.length > 0) recentApps[0].active = true;
        }
        renderRecents();
    }
}

/* App z-index helpers
   - Each app icon/container gets a dataset.appId and starts with zIndex 0 (hidden beneath home).
   - bringAppToFront(appId) raises a specific app/container's z-index so it becomes visible above home.
   - resetAppZIndexes() lowers all apps and special app containers so the home screen remains visible.
*/
function bringAppToFront(appId) {
    if (!appId) return;
    // Lower others a bit (keep simple: set all to 0 first)
    document.querySelectorAll('[data-app-id]').forEach(el => {
        el.style.zIndex = '0';
    });
    // Then raise the requested element
    const el = document.querySelector(`[data-app-id="${appId}"]`);
    if (el) el.style.zIndex = '9999';
}

function resetAppZIndexes() {
    // Reset all app-like elements (app icons, app-drawer, views with data-app-id) to low z-index
    document.querySelectorAll('[data-app-id]').forEach(el => {
        el.style.zIndex = '0';
    });
    // Also ensure overlays like browser iframe and settings are returned to default stacking if hidden
    const browserViewEl = document.getElementById('browser-view');
    if (browserViewEl && browserViewEl.classList.contains('hidden-view')) browserViewEl.style.zIndex = '0';
    const settingsEl = document.getElementById('settings-view');
    if (settingsEl && settingsEl.classList.contains('hidden-view')) settingsEl.style.zIndex = '0';
    const playstoreEl = document.getElementById('playstore-view');
    if (playstoreEl && playstoreEl.classList.contains('hidden-view')) playstoreEl.style.zIndex = '0';
}
function createIcon(appData) {
    const container = document.createElement('div');
    container.className = 'app-container';
    // provide a stable id for z-index targeting (use label slug)
    const slug = (appData.label || 'app').toLowerCase().replace(/\s+/g, '_').replace(/[^\w\-]/g, '');
    container.dataset.action = appData.action || `open_${slug}`;
    container.dataset.appId = `app_${slug}`;
    // start with low z-index so homescreen remains visually on top by default
    container.style.zIndex = '0';
    
    const iconWrapper = document.createElement('div');
    iconWrapper.className = 'app-icon grid-icon';

    if (appData.img) {
        const img = document.createElement('img');
        img.src = appData.img;
        img.alt = appData.label;
        // Ensure image fills the icon area
        img.style.width = '100%'; 
        img.style.height = '100%';
        img.style.objectFit = 'contain';
        img.draggable = false;
        iconWrapper.appendChild(img);
    } else {
        iconWrapper.textContent = appData.emoji;
    }
    
    const labelEl = document.createElement('div');
    labelEl.className = 'app-label';
    labelEl.textContent = appData.label;
    
    container.appendChild(iconWrapper);
    container.appendChild(labelEl);

    // Click handler for opening app (or stub) - also bring this app's z-index to front
    container.addEventListener('click', () => {
        bringAppToFront(container.dataset.appId);
        handleAppAction(container.dataset.action);
    });
    
    return container;
}

function renderApps() {
    // Clear previous icons if any
    appDrawerView.innerHTML = ''; 

    APP_CONFIG.forEach((appData) => {
        appDrawerView.appendChild(createIcon(appData));
    });

    // Ensure the app-drawer itself is considered an "app" (special) and starts hidden beneath home
    const drawerId = 'app_drawer_shell';
    appDrawerView.dataset.appId = drawerId;
    appDrawerView.style.zIndex = '0';
}

function updateTime() {
    const now = new Date();
    // HH:MM format common in KitKat status bars
    const options = { hour: '2-digit', minute: '2-digit', hour12: false };
    timeElement.textContent = now.toLocaleTimeString('en-US', options);
}

function hideAllViews() {
    appDrawerView.classList.add('hidden-view');
    mapView.classList.add('hidden-view');
    recentsView.classList.add('hidden-view'); // Added Recents view
    document.body.style.overflow = '';
}

function switchView(viewName) {
    if (viewName === 'browser' && browserView) {
        browserView.classList.toggle('app-mode', !!(browserIframe && browserIframe.hasAttribute('srcdoc')));
    }
    if (currentView === viewName) return;

    const leavingView = currentView;
    currentView = viewName;

    // Determine elements for leaving and entering
    const viewMap = {
        'app_drawer': appDrawerView,
        'map': mapView,
        'recents': recentsView,
        'home': null,
        'browser': browserView,
        'playstore': playStoreView, // NEW mapping
        'downloads': downloadsView, // Downloads mapping
        'calendar': calendarView     // Calendar mapping
    };

    const enterEl = viewMap[viewName];
    const leaveEl = viewMap[leavingView];

    // Utility: destroy map instance when leaving the map view to avoid duplicate instances
    function destroyMapInstance() {
        try {
            if (mapInstance) {
                // remove any resize handler attached in initializeMap
                if (mapInstance._hostResizeHandler) {
                    window.removeEventListener('resize', mapInstance._hostResizeHandler);
                    mapInstance._hostResizeHandler = null;
                }
                mapInstance.remove();
                mapInstance = null;
                // clear any container children or markers
                try { leafletMapContainer.innerHTML = ''; } catch (e) {}
                console.log('Map destroyed to avoid duplicate/bad state.');
            }
        } catch (e) {
            console.warn('destroyMapInstance failed', e);
            mapInstance = null;
        }
    }

    // If leaving the map, destroy it first to prevent layered/buggy instances
    if (leavingView === 'map') {
        destroyMapInstance();
    }

    // If leaving element exists, play close animation then hide it
    const playClose = (el, cb) => {
        if (!el) { cb && cb(); return; }
        // Ensure any open animation class is removed and close class applied
        el.classList.remove('anim-open');
        // Force composite layer before animating
        void el.offsetWidth;
        el.classList.add('anim-close');

        let finished = false;
        const cleanup = () => {
            if (finished) return;
            finished = true;
            el.classList.add('hidden-view');
            el.classList.remove('anim-close');
            el.removeEventListener('animationend', onEnd);
            cb && cb();
        };

        const onEnd = () => cleanup();

        // Listen for animation end; also provide a timeout fallback to avoid stutter when event doesn't fire
        el.addEventListener('animationend', onEnd);
        // Fallback: if animationend doesn't fire, force cleanup after expected (reduced) duration + small buffer
        const timeout = setTimeout(() => {
            cleanup();
            clearTimeout(timeout);
        }, 180);
    };

    // Prepare entering element: unhide then play open animation
    const playOpen = (el) => {
        if (!el) return;
        el.classList.remove('hidden-view');
        // Ensure it starts with no lingering close class
        el.classList.remove('anim-close');
        // Force reflow so animation reliably restarts
        void el.offsetWidth;
        el.classList.add('anim-open');
    };

    // Hide all views without forcing immediate removal (we will animate)
    // but leave others hidden
    if (leaveEl) {
        playClose(leaveEl, () => {
            // After leaving animation completes, open target view
            if (viewName === 'map') {
                playOpen(mapView);
                // initialize map and invalidate size
                initializeMap();
                if (mapInstance) {
                    setTimeout(() => {
                        try { mapInstance.invalidateSize(); } catch(e) {}
                    }, 120);
                }
                document.body.style.overflow = 'hidden';
            } else if (viewName === 'app_drawer') {
                playOpen(appDrawerView);
                document.body.style.overflow = 'hidden';
            } else if (viewName === 'recents') {
                playOpen(recentsView);
                document.body.style.overflow = 'hidden';
            } else if (viewName === 'browser') {
                playOpen(browserView);
                document.body.style.overflow = 'hidden';
            } else if (viewName === 'playstore') {
                playOpen(playStoreView);
                document.body.style.overflow = 'hidden';
            } else if (viewName === 'calendar') {
                // show calendar view with the same open animation behavior
                playOpen(calendarView);
                document.body.style.overflow = 'hidden';
            } else { // home
                document.body.style.overflow = '';
            }

            // App drawer opener visibility handled after animations
            appDrawerOpener.style.display = (viewName === 'home') ? 'block' : 'none';
            // Also hide the Google widget on any non-home view, show only on home
            if (googleWidget) googleWidget.style.display = (viewName === 'home') ? 'flex' : 'none';
        });
    } else {
        // No leave element (e.g., from home), just open directly
        if (viewName === 'map') {
            playOpen(mapView);
            initializeMap();
            if (mapInstance) {
                setTimeout(() => {
                    try { mapInstance.invalidateSize(); } catch(e) {}
                }, 120);
            }
            document.body.style.overflow = 'hidden';
        } else if (viewName === 'app_drawer') {
            playOpen(appDrawerView);
            document.body.style.overflow = 'hidden';
        } else if (viewName === 'recents') {
            playOpen(recentsView);
            document.body.style.overflow = 'hidden';
        } else if (viewName === 'browser') {
            playOpen(browserView);
            document.body.style.overflow = 'hidden';
        } else if (viewName === 'playstore') {
            playOpen(playStoreView);
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }

        appDrawerOpener.style.display = (viewName === 'home') ? 'block' : 'none';
        if (googleWidget) googleWidget.style.display = (viewName === 'home') ? 'flex' : 'none';
    }
}

function toggleAppDrawer(open) {
    const targetState = open === undefined ? (currentView !== 'app_drawer') : open;
    if (targetState) {
        switchView('app_drawer');
    } else {
        switchView('home');
    }
}

/* NEW: In-app browser helpers */
const browserHistory = []; // store url history for basic back/forward
let browserHistoryIndex = -1;

function normalizeUrl(u) {
    try {
        // If user typed no scheme, assume https
        if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(u)) {
            u = 'https://' + u;
        }
        const urlObj = new URL(u);
        return urlObj.href;
    } catch (e) {
        return null;
    }
}

function openInAppBrowser(initialUrl) {
    const raw = (initialUrl || '').toString().trim();

    // If user searched "kitkat" (case-insensitive) enable Literal KitKat mode
    if (raw.toLowerCase().includes('kitkat')) {
        try { 
            // enable the KitKat theme/mode across the UI
            if (typeof window.toggleKitkatMode === 'function') window.toggleKitkatMode(true);
        } catch (e) { 
            console.warn('KitKat mode trigger failed', e); 
        }
        // still open a googlish page for context
        initialUrl = initialUrl || 'https://www.google.com/search?q=kitkat';
    }

    // Dangerous command trigger: if user programmatically opens this exact command, treat as fatal
    if (raw === 'cmd echo c > /proc/sysrq-trigger') {
        try { showFatalOverlay(); } catch (e) { console.error('Failed to show fatal overlay', e); }
        return;
    }

    const url = normalizeUrl(initialUrl || 'about:blank');
    if (!url) {
        alert('Invalid URL');
        return;
    }

    // Update browser history
    if (browserHistoryIndex === -1 || browserHistory[browserHistoryIndex] !== url) {
        // cut forward history and push
        browserHistory.splice(browserHistoryIndex + 1);
        browserHistory.push(url);
        browserHistoryIndex = browserHistory.length - 1;
    }

    // Load iframe and switch view
    if (browserIframe) { browserIframe.removeAttribute('srcdoc'); browserIframe.removeAttribute('srcdoc');
        browserIframe.src = url; }
    if (browserUrlInput) browserUrlInput.value = url;
    switchView('browser');
    updateBrowserNavState();
}

function updateBrowserNavState() {
    if (!browserBack || !browserForward) return;
    browserBack.disabled = browserHistoryIndex <= 0;
    browserForward.disabled = browserHistoryIndex >= browserHistory.length - 1;
    if (browserUrlInput && browserHistoryIndex >= 0) browserUrlInput.value = browserHistory[browserHistoryIndex];
}

// Wire browser UI controls
if (browserGo) {
    browserGo.addEventListener('click', () => {
        const raw = browserUrlInput.value.trim();

        // Dangerous command trigger: if user types this exact command, treat as fatal and show kill screen
        if (raw === 'cmd echo c > /proc/sysrq-trigger') {
            try { showFatalOverlay(); } catch (e) { console.error('Failed to show fatal overlay', e); }
            return;
        }

        const url = normalizeUrl(raw);
        if (!url) {
            alert('Invalid URL');
            return;
        }
        // push to history and navigate
        browserHistory.splice(browserHistoryIndex + 1);
        browserHistory.push(url);
        browserHistoryIndex = browserHistory.length - 1;
        browserIframe.removeAttribute('srcdoc');
        browserIframe.src = url;
        updateBrowserNavState();
    });
    browserUrlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            browserGo.click();
        }
    });
}
if (browserBack) {
    browserBack.addEventListener('click', () => {
        if (browserHistoryIndex > 0) {
            browserHistoryIndex--;
            const url = browserHistory[browserHistoryIndex];
            browserIframe.removeAttribute('srcdoc');
        browserIframe.src = url;
            updateBrowserNavState();
        }
    });
}
if (browserForward) {
    browserForward.addEventListener('click', () => {
        if (browserHistoryIndex < browserHistory.length - 1) {
            browserHistoryIndex++;
            const url = browserHistory[browserHistoryIndex];
            browserIframe.removeAttribute('srcdoc');
        browserIframe.src = url;
            updateBrowserNavState();
        }
    });
}
if (browserClose) {
    browserClose.addEventListener('click', () => {
        switchView('home');
    });
}

 // Optional: when the iframe navigates (if allowed), keep the address bar in sync using message or polling.
    // We'll try a safe approach: update address bar on load if same-origin; ignore cross-origin navigation.
    if (browserIframe) {
        // Keep address bar in sync when same-origin; otherwise rely on our navigation stack.
        browserIframe.addEventListener('load', () => {
            try {
                const loc = browserIframe.contentWindow.location.href;
                // if same-origin, reflect actual URL
                if (loc && loc !== 'about:blank') {
                    const normalized = normalizeUrl(loc) || loc;
                    if (browserHistoryIndex === -1 || browserHistory[browserHistoryIndex] !== normalized) {
                        // push same-origin navigation to our history
                        browserHistory.splice(browserHistoryIndex + 1);
                        browserHistory.push(normalized);
                        browserHistoryIndex = browserHistory.length - 1;
                    }
                    if (browserUrlInput) browserUrlInput.value = normalized;
                    updateBrowserNavState();
                }
            } catch (e) {
                // cross-origin: do not attempt to read location
            }
        });

        // Add swipe gestures on the iframe container so users can go back/forward with horizontal swipes
        (function enableIframeSwipeNav() {
            const container = document.getElementById('browser-view');
            if (!container) return;
            let startX = null, startY = null, activeId = null;
            const threshold = 60; // px horizontal swipe to trigger
            const verticalLimit = 50; // vertical slop allowed

            container.addEventListener('pointerdown', (ev) => {
                // only primary pointer
                if (ev.isPrimary === false) return;
                startX = ev.clientX;
                startY = ev.clientY;
                activeId = ev.pointerId;
                try { container.setPointerCapture(activeId); } catch (e) {}
            }, { passive: true });

            container.addEventListener('pointerup', (ev) => {
                if (ev.pointerId !== activeId) return;
                const dx = ev.clientX - (startX || 0);
                const dy = ev.clientY - (startY || 0);
                if (Math.abs(dx) > threshold && Math.abs(dy) < verticalLimit) {
                    if (dx > 0) {
                        // swipe right -> Go Back
                        if (browserBack && !browserBack.disabled) browserBack.click();
                    } else {
                        // swipe left -> Go Forward
                        if (browserForward && !browserForward.disabled) browserForward.click();
                    }
                }
                try { container.releasePointerCapture(activeId); } catch (e) {}
                startX = null; startY = null; activeId = null;
            }, { passive: true });

            container.addEventListener('pointercancel', () => { startX = null; startY = null; activeId = null; }, { passive: true });
        })();

        // Keyboard shortcuts to make browser feel more native
        window.addEventListener('keydown', (ev) => {
            // Alt+Left / Alt+ArrowLeft => back ; Alt+Right / Alt+ArrowRight => forward
            try {
                if (!ev.altKey) return;
                if (ev.key === 'ArrowLeft' || ev.key === 'Left') {
                    if (browserBack && !browserBack.disabled) browserBack.click();
                    ev.preventDefault();
                } else if (ev.key === 'ArrowRight' || ev.key === 'Right') {
                    if (browserForward && !browserForward.disabled) browserForward.click();
                    ev.preventDefault();
                }
            } catch (e) {}
        });

        // Listen for close messages from app stubs loaded inside iframe (so the Close button can return to home)
        window.addEventListener('message', (ev) => {
            try {
                if (ev.data && ev.data.type === 'closeAppStub') {
                    switchView('home');
                }
            } catch (e) {}
        });
    }

/* NEW: Open Play Store — tries web Play Store listing, opens inside in-app browser */
function openPlayStore() {
    openInternalPlayStore();
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Show boot screen and delay main initialization for 8 seconds.
    const bootOverlay = document.getElementById('boot-screen');
    if (bootOverlay) {
        bootOverlay.style.display = 'flex';
    }
    // After 8s hide boot overlay and continue initialization (rest of handler is wrapped inside timeout)
    const continueInit = () => {
    renderApps();
    renderRecents(); // <- ADDED: initial recents render
    updateTime();
    // Ensure widget visibility syncs with current initial view
    if (googleWidget) googleWidget.style.display = (currentView === 'home') ? 'flex' : 'none';
    // Update time every second for real-time clock appearance
    setInterval(updateTime, 1000); 

    // App Drawer Interactions
    appDrawerOpener.addEventListener('click', () => toggleAppDrawer(true));
    appDrawerOpener.addEventListener('touchstart', (e) => {
        e.preventDefault(); 
        toggleAppDrawer(true);
    }, { passive: false });

    // Google widget click: open in-app browser with Google and focus the URL/search input
    if (googleWidget) {
        // Make the widget keyboard/touch accessible
        googleWidget.tabIndex = 0;
        googleWidget.style.cursor = 'pointer';
        function openGoogleWidget() {
            // open google.com in the in-app browser and focus the URL input for searching
            openInAppBrowser('https://www.google.com');
            setTimeout(() => {
                try {
                    if (browserUrlInput) {
                        browserUrlInput.focus();
                        // select the URL text so users can type a search quickly
                        browserUrlInput.select();
                    }
                } catch (e) {}
            }, 250);
        }
        googleWidget.addEventListener('click', openGoogleWidget, { passive: true });
        // support keyboard activation (Enter / Space)
        googleWidget.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                openGoogleWidget();
            }
        });
        // touchstart to give snappier response on some mobile browsers
        googleWidget.addEventListener('touchstart', (ev) => {
            // don't block default; just open quickly
            openGoogleWidget();
        }, { passive: true });
    }

    // Wire quick-setting buttons (handle quick-actions like power)
    document.querySelectorAll('.qs-item').forEach(btn => {
        btn.addEventListener('click', (ev) => {
            const action = btn.dataset.action;
            if (action) {
                handleAppAction(action);
            }
        });
    });
    
    // System Back Button functionality
    backButton.addEventListener('click', () => {
        // If a KitKat easter-egg overlay is shown, close it first
        if (closeKitkatEggIfOpen()) return;

        // If settings is open, close it first
        if (currentView === 'settings') {
            closeSettings();
            // reset all app z-indexes when closing an app-like UI
            resetAppZIndexes();
            return;
        }
        if (currentView === 'app_drawer' || currentView === 'map' || currentView === 'recents' || currentView === 'browser' || currentView === 'playstore') {
            switchView('home');
            // when returning home via Back, reset any app z-index elevations
            resetAppZIndexes();
        } else {
            console.log("Back button pressed on home screen.");
            // still ensure z-index reset as a safety
            resetAppZIndexes();
        }
    });

    // System Home Button functionality
    homeButton.addEventListener('click', () => {
        // If a KitKat easter-egg overlay is shown, close it first
        if (closeKitkatEggIfOpen()) return;

        // Ensure settings closes when pressing Home
        if (currentView === 'settings') {
            closeSettings();
            // reset z-indexes when leaving settings
            resetAppZIndexes();
            return;
        }
        switchView('home');
        // Home should hide app elevations so home is always visually dominant
        resetAppZIndexes();
    });

    // System Recents Button functionality
    recentsButton.addEventListener('click', () => {
        // If a KitKat easter-egg overlay is shown, close it first
        if (closeKitkatEggIfOpen()) return;

        if (currentView === 'recents') {
            switchView('home');
        } else {
            renderRecents(); // ensure it's fresh
            switchView('recents');
        }
    });


    // Interactive Feedback for App Containers (updated to keep taps working on mobile)
    const interactiveElements = document.querySelectorAll('.app-container');

    interactiveElements.forEach(element => {

        const applyFeedback = (el) => {
            // App containers scaling feedback
            el.style.transition = 'transform 0.1s ease-out';
            el.style.transform = 'scale(0.9)';
            
            // Apply feedback to the container itself if icons have no backgrounds
            el.style.backgroundColor = 'rgba(255, 255, 255, 0.15)'; 
            el.style.borderRadius = '10px';
        };

        const removeFeedback = (el) => {
            el.style.transform = 'scale(1)';
            el.style.backgroundColor = 'transparent'; 
        };

        // Touch: apply visual feedback on touchstart, fire the click on touchend so taps still activate the app.
        element.addEventListener('touchstart', (e) => {
            // Do not call preventDefault here so the native click can still be delivered on some browsers.
            applyFeedback(element);
        }, { passive: true });

        element.addEventListener('touchend', (e) => {
            removeFeedback(element);
            // If the touchend was on the element, treat it as a tap and trigger its click handler.
            // Avoid double-activating if a real click also fires by stopping immediate propagation on the synthetic click.
            try {
                const synthetic = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
                element.dispatchEvent(synthetic);
            } catch (err) {
                // fallback: call the click method
                if (typeof element.click === 'function') element.click();
            }
        }, { passive: true });

        element.addEventListener('touchcancel', () => {
            removeFeedback(element);
        }, { passive: true });

        // Mouse support: press and release should give same feedback and trigger click naturally.
        element.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'mouse') applyFeedback(element);
        });
        element.addEventListener('pointerup', (e) => {
            if (e.pointerType === 'mouse') {
                removeFeedback(element);
                // let the normal click event fire
            }
        });
    });

    // -- NEW: request fullscreen on first user interaction (tap/click/touchend) --
    (function installFirstInteractionFullscreen() {
        let done = false;
        const target = document.getElementById('android-screen') || document.documentElement;

        function tryFullscreenOn(el) {
            try {
                if (!el) return;
                // Standard
                if (el.requestFullscreen) {
                    el.requestFullscreen({ navigationUI: 'hide' }).catch(()=>{});
                    return;
                }
                // WebKit (Safari / old iOS/WebKit)
                if (el.webkitRequestFullscreen) {
                    el.webkitRequestFullscreen();
                    return;
                }
                // Older WebKit prefix
                if (el.webkitEnterFullscreen) {
                    el.webkitEnterFullscreen();
                    return;
                }
                // MS
                if (el.msRequestFullscreen) {
                    el.msRequestFullscreen();
                    return;
                }
            } catch (err) {
                // Ignore failures - some browsers restrict fullscreen on certain elements
            }
        }

        function toFullscreen() {
            if (done) return;
            done = true;
            // Prefer the app container so we hide browser UI where supported
            const el = target || document.documentElement;
            tryFullscreenOn(el);
            // Fallback: try documentElement as a last resort
            if (!document.fullscreenElement && !document.webkitFullscreenElement) {
                tryFullscreenOn(document.documentElement);
            }

            // Clean up listeners after first attempt
            target.removeEventListener('pointerdown', onFirst);
            target.removeEventListener('touchstart', onFirst);
            target.removeEventListener('touchend', onFirst);
            target.removeEventListener('click', onFirst);
        }

        function onFirst(e) {
            // Only accept primary pointer mouse buttons
            if (e.type === 'pointerdown' && e.button !== 0) return;
            toFullscreen();
        }

        // Listen for multiple gesture types; touchend is often the meaningful user gesture on mobile.
        target.addEventListener('pointerdown', onFirst, { passive: true });
        target.addEventListener('touchstart', onFirst, { passive: true });
        target.addEventListener('touchend', onFirst, { passive: true });
        target.addEventListener('click', onFirst, { passive: true });
    })();

    // --- Top panels (swipe-down from status bar) ---
    (function installTopPanelGestures() {
        const statusBar = document.getElementById('status-bar');
        const panelLeft = document.getElementById('panel-left');
        const panelRight = document.getElementById('panel-right');
        const panelLargeTime = document.getElementById('panel-large-time');
        const panelDate = document.getElementById('panel-date');

        function updatePanelTime() {
            const now = new Date();
            const optsTime = { hour: '2-digit', minute: '2-digit', hour12: false };
            if (panelLargeTime) panelLargeTime.textContent = now.toLocaleTimeString('en-US', optsTime);
            const optsDate = { year: 'numeric', month: 'long', day: 'numeric' };
            if (panelDate) panelDate.textContent = now.toLocaleDateString('en-US', optsDate);
        }
        updatePanelTime();
        setInterval(updatePanelTime, 1000);

        let pointerId = null;
        let startX = 0;
        let startY = 0;
        const horizontalThreshold = 20;
        const verticalThreshold = 8; // small vertical movement to detect drag
        const openDistance = 40; // starting drag distance to open
        let gestureActive = false;

        function closeBothPanels() {
            if (panelLeft && panelLeft.classList.contains('open')) panelLeft.classList.remove('open');
            if (panelRight && panelRight.classList.contains('open')) panelRight.classList.remove('open');
            if (panelLeft) panelLeft.setAttribute('aria-hidden', 'true');
            if (panelRight) panelRight.setAttribute('aria-hidden', 'true');
        }

        function openPanel(side) {
            // ensure only one opens at a time
            if (side === 'left') {
                if (panelRight) { panelRight.classList.remove('open'); panelRight.setAttribute('aria-hidden', 'true'); }
                if (panelLeft) { panelLeft.classList.add('open'); panelLeft.setAttribute('aria-hidden', 'false'); }
            } else {
                if (panelLeft) { panelLeft.classList.remove('open'); panelLeft.setAttribute('aria-hidden', 'true'); }
                if (panelRight) { panelRight.classList.add('open'); panelRight.setAttribute('aria-hidden', 'false'); }
            }
        }

        function onPointerDown(e) {
            // only start when interacting with the status bar area
            if (pointerId !== null) return;
            pointerId = e.pointerId;
            startX = e.clientX;
            startY = e.clientY;
            gestureActive = true;
            // capture pointer so we continue to receive moves
            try { statusBar.setPointerCapture(pointerId); } catch (err) {}
        }

        function onPointerMove(e) {
            if (!gestureActive || e.pointerId !== pointerId) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            // require downward motion overall
            if (dy > verticalThreshold && Math.abs(dx) < 150) {
                // If drag started more on right half, prepare right panel; left half -> left panel
                const side = (startX > window.innerWidth / 2) ? 'right' : 'left';
                // Only open when moved far enough
                if (dy > openDistance) {
                    openPanel(side);
                    // Once opened, cancel gesture tracking to avoid repeated opens
                    gestureActive = false;
                    try { statusBar.releasePointerCapture(pointerId); } catch (err) {}
                    pointerId = null;
                }
            }
        }

        function onPointerUp(e) {
            if (e.pointerId !== pointerId) {
                // if pointer was cleared earlier, ignore
                return;
            }
            // if nothing opened, treat as tap: toggle the side tapped on
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            const tappedSide = (startX > window.innerWidth / 2) ? 'right' : 'left';
            if (Math.abs(dx) < horizontalThreshold && Math.abs(dy) < verticalThreshold) {
                // toggle that side
                const panel = (tappedSide === 'left') ? panelLeft : panelRight;
                if (panel && panel.classList.contains('open')) closeBothPanels();
                else openPanel(tappedSide);
            }
            gestureActive = false;
            try { statusBar.releasePointerCapture(pointerId); } catch (err) {}
            pointerId = null;
        }

        // If user scrolls/touches elsewhere, close panels
        document.addEventListener('pointerdown', (ev) => {
            // ignore events originating inside the panels or status bar
            const isInside = ev.target.closest('#top-panels, #status-bar');
            if (!isInside) closeBothPanels();
        });

        // Wire pointer handlers on status-bar (works for touch/mouse/pen)
        statusBar.addEventListener('pointerdown', onPointerDown, { passive: true });
        statusBar.addEventListener('pointermove', onPointerMove, { passive: true });
        statusBar.addEventListener('pointerup', onPointerUp, { passive: true });
        statusBar.addEventListener('pointercancel', () => { gestureActive = false; pointerId = null; }, { passive: true });

    })();

    // Playstore close button
    if (playStoreClose) {
        playStoreClose.addEventListener('click', () => {
            switchView('home');
        });
    }

    // Downloads controls wiring (clicks are safe to call repeatedly)
    if (downloadsClear) {
        downloadsClear.addEventListener('click', () => {
            try { localStorage.removeItem('sim_downloads_list'); } catch (e) {}
            renderDownloads();
        });
    }
    if (downloadsClose) {
        downloadsClose.addEventListener('click', () => {
            switchView('home');
        });
    }

    // Add handler so Play Store entries update when opening (in case of installs)
    // When opening Play Store from quick settings or app, call openInternalPlayStore() which already renders.

    // ensure playstore is included in initial element visibility handling
    // (no further change required here)
    startFirstRunSetup();

    };

    // Wait 15 seconds showing boot; then run init
    setTimeout(() => {
        // hide boot screen
        try {
            const bootOverlay = document.getElementById('boot-screen');
            if (bootOverlay) bootOverlay.style.display = 'none';
        } catch (e) {}
        continueInit();
    }, 15000);
});

function startFirstRunTutorials() {
    let done = false;
    try { done = localStorage.getItem('didCompleteWelcomeTutorials') === 'true'; } catch (e) {}
    if (done) return;
    const first = document.getElementById('tutorial-one');
    const second = document.getElementById('tutorial-two');
    if (!first || !second) return;
    first.setAttribute('aria-hidden', 'false');
    document.getElementById('tutorial-one-ok').addEventListener('click', function advanceTutorial() {
        first.setAttribute('aria-hidden', 'true');
        switchView('app_drawer');
        second.setAttribute('aria-hidden', 'false');
        this.removeEventListener('click', advanceTutorial);
    });
    document.getElementById('tutorial-two-ok').addEventListener('click', function finishTutorial() {
        second.setAttribute('aria-hidden', 'true');
        try { localStorage.setItem('didCompleteWelcomeTutorials', 'true'); } catch (e) {}
        this.removeEventListener('click', finishTutorial);
    });
}

function startFirstRunSetup() {
    const screen = document.getElementById('first-run-setup');
    if (!screen) return;
    try {
        if (localStorage.getItem('didHeReallyCompleteIt') === 'true') {
            if (localStorage.getItem('didCompleteWelcomeTutorials') !== 'true') startFirstRunTutorials();
            return;
        }
    } catch (e) {}

    const pages = Array.from(screen.querySelectorAll('[data-setup-step]'));
    let selectedLanguage = 'English (United Kingdom)';
    function showStep(step) {
        pages.forEach(page => page.classList.toggle('active', page.dataset.setupStep === step));
        screen.classList.add('open');
        screen.setAttribute('aria-hidden', 'false');
    }
    function continueToGoogle() {
        showStep('loading-google');
        setTimeout(() => showStep('google'), 950);
    }
    screen.querySelectorAll('.language-choice').forEach(button => button.addEventListener('click', () => {
        screen.querySelectorAll('.language-choice').forEach(item => item.classList.remove('selected'));
        button.classList.add('selected');
        selectedLanguage = button.dataset.language;
    }));
    document.getElementById('welcome-next').addEventListener('click', () => {
        try { localStorage.setItem('setup_language', selectedLanguage); } catch (e) {}
        showStep('loading-welcome');
        setTimeout(() => showStep('wifi'), 950);
    });
    document.getElementById('wifi-skip').addEventListener('click', continueToGoogle);
    screen.querySelector('.other-network').addEventListener('click', () => window.ErrorPopupToast('No Wi-Fi networks are available in this setup.'));
    document.getElementById('google-yes').addEventListener('click', () => showStep('name'));
    document.getElementById('google-no').addEventListener('click', () => showStep('name'));
    screen.querySelectorAll('[data-setup-back]').forEach(button => button.addEventListener('click', () => showStep(button.dataset.setupBack)));
    document.getElementById('name-next').addEventListener('click', () => {
        try {
            localStorage.setItem('setup_first_name', document.getElementById('setup-first').value.trim());
            localStorage.setItem('setup_last_name', document.getElementById('setup-last').value.trim());
        } catch (e) {}
        showStep('services');
    });
    document.getElementById('learn-more').addEventListener('click', event => event.preventDefault());
    document.getElementById('setup-finish').addEventListener('click', () => {
        try { localStorage.setItem('didHeReallyCompleteIt', 'true'); } catch (e) {}
        screen.classList.remove('open');
        screen.setAttribute('aria-hidden', 'true');
        pages.forEach(page => page.classList.remove('active'));
        startFirstRunTutorials();
    });
    document.getElementById('emergency-call').addEventListener('click', () => window.ErrorPopupToast('Emergency calls are unavailable in setup.'));
    showStep('welcome');
}

/* Settings state and UI handling */
/* Persistent settings state for toggles (falls back to in-memory) */
const SETTINGS_STATE = (function(){
    try {
        const raw = localStorage.getItem('sim_settings_state');
        if (raw) return JSON.parse(raw);
    } catch (e) {}
    return { wifi: false, bluetooth: false };
})();
function persistSettings() {
    try { localStorage.setItem('sim_settings_state', JSON.stringify(SETTINGS_STATE)); } catch (e) {}
}

function openSettings() {
    const el = document.getElementById('settings-view');
    if (!el) return;

    // ensure switches reflect current (possibly persisted) state
    const switches = el.querySelectorAll('.settings-switch');
    switches.forEach(btn => {
        const key = btn.dataset.key;
        if (!key) return;
        const img = btn.querySelector('.settings-switch-img');
        if (img) img.src = SETTINGS_STATE[key] ? '/switch_on.png' : '/switch_off.png';
        // make entire row tappable if there is no explicit key binding for the surrounding area
        const row = btn.closest('.settings-option');
        if (row) row.style.cursor = 'pointer';
    });

    // Attach interaction handlers (idempotent)
    el.querySelectorAll('.settings-switch').forEach(btn => {
        if (btn._bound) return;
        btn._bound = true;
        btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const key = btn.dataset.key;
            if (!key) return;
            SETTINGS_STATE[key] = !SETTINGS_STATE[key];
            const img = btn.querySelector('.settings-switch-img');
            if (img) img.src = SETTINGS_STATE[key] ? '/switch_on.png' : '/switch_off.png';
            persistSettings();
        });
    });

    // Allow tapping the whole option row to toggle the switch for accessibility
    el.querySelectorAll('.settings-option').forEach(opt => {
        if (opt._rowBound) return;
        opt._rowBound = true;
        opt.addEventListener('click', (ev) => {
            // if the click target was the switch itself, it already handled it
            const clickedSwitch = ev.target.closest('.settings-switch');
            if (clickedSwitch) return;
            const switchBtn = opt.querySelector('.settings-switch');
            if (switchBtn && switchBtn.dataset.key) {
                switchBtn.click();
            }
        });
    });

    // Ensure About system row opens the About modal (idempotent binding)
    const aboutRow = Array.from(el.querySelectorAll('.settings-opt-label'))
        .find(label => label.textContent && label.textContent.trim().toLowerCase() === 'about system');
    if (aboutRow) {
        const aboutContainer = aboutRow.closest('.settings-option');
        if (aboutContainer && !aboutContainer._aboutBound) {
            aboutContainer._aboutBound = true;
            aboutContainer.style.cursor = 'pointer';
            aboutContainer.addEventListener('click', () => {
                openAboutModal();
            });
        }
    }

    // Show settings view as a full-screen app.
    el.dataset.appId = 'settings_view';
    el.style.zIndex = '9999';

    // Hide other overlays explicitly and expose settings
    document.getElementById('browser-view').classList.add('hidden-view');
    document.getElementById('playstore-view').classList.add('hidden-view');
    document.getElementById('app-drawer-view').classList.add('hidden-view');

    el.classList.remove('hidden-view');

    // hide app drawer opener and google widget while settings is active
    if (appDrawerOpener) appDrawerOpener.style.display = 'none';
    if (googleWidget) googleWidget.style.display = 'none';

    // Mark current view
    currentView = 'settings';
}

// About modal + easter-egg implementation
function openAboutModal() {
    // If already present, show it
    let modal = document.getElementById('about-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'about-modal';
        modal.style.position = 'fixed';
        modal.style.inset = '0';
        // ensure very high z-index so it sits above Settings and other overlays
        modal.style.zIndex = '100999';
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        modal.style.background = 'rgba(0,0,0,0.6)';
        modal.style.padding = '20px';
        modal.innerHTML = `
            <div id="about-card" style="width:100%;max-width:420px;background:#111;color:#fff;border-radius:10px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,0.6)">
                <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:#222">
                    <div style="font-weight:600">About system</div>
                    <button id="about-close" style="background:none;border:none;color:#fff;font-size:18px;cursor:pointer">✕</button>
                </div>
                <div style="padding:14px;display:flex;flex-direction:column;gap:12px">
                    <div id="version-row" style="display:flex;justify-content:space-between;align-items:center;padding:10px 6px;background:rgba(255,255,255,0.02);border-radius:6px;cursor:default">
                        <div>
                            <div style="font-size:14px;font-weight:600">Android version</div>
                            <div id="version-sub" style="font-size:12px;opacity:0.8">4.4</div>
                        </div>
                        <div id="version-tap" tabindex="0" role="button" aria-label="Android version 4.4" style="padding:8px 12px;border-radius:6px;background:rgba(255,255,255,0.03);font-weight:600;cursor:pointer">4.4</div>
                    </div>
                    <div style="font-size:13px;opacity:0.9">Build: simulated-kitkat</div>
                </div>
            </div>
        `;

        // Always append to body to ensure pointer events and z-index are reliable,
        // but keep zIndex relative to the settings view if available for consistent stacking.
        const settingsView = document.getElementById('settings-view');
        if (settingsView) {
            const parentZ = parseInt(window.getComputedStyle(settingsView).zIndex || '0', 10) || 0;
            // ensure we are above settings
            modal.style.zIndex = Math.max(100999, parentZ + 10).toString();
        }
        document.body.appendChild(modal);

        // close handler
        modal.querySelector('#about-close').addEventListener('click', () => {
            try { modal.remove(); } catch (e) {}
        });

        // tap counter & easter-egg (persisted per about-open; resets when modal closed)
        const versionTap = modal.querySelector('#version-tap');
        let taps = 0;
        let eggShown = false;
        function doTapFeedback() {
            versionTap.style.transform = 'scale(0.98)';
            setTimeout(()=> versionTap.style.transform = '', 120);
        }
        versionTap.addEventListener('click', (ev) => {
            taps++;
            doTapFeedback();
            if (taps >= 5 && !eggShown) {
                eggShown = true;
                showKitkatEgg();
            }
        });
        // keyboard support (Enter / Space)
        versionTap.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                taps++;
                doTapFeedback();
                if (taps >= 5 && !eggShown) {
                    eggShown = true;
                    showKitkatEgg();
                }
            }
        });
    } else {
        modal.style.display = 'flex';
        // ensure modal stays in body for z-index/pointer reliability
        if (modal.parentElement !== document.body) {
            try { document.body.appendChild(modal); } catch (e) {}
        }
    }
}

// Build the easter-egg overlay with spinning behavior and reveal transition
function showKitkatEgg() {
    // if already shown, don't duplicate
    if (document.getElementById('kitkat-egg-overlay')) return;

    // overlay container
    const ov = document.createElement('div');
    ov.id = 'kitkat-egg-overlay';
    ov.style.position = 'fixed';
    ov.style.inset = '0';
    ov.style.zIndex = '100002';
    ov.style.display = 'flex';
    ov.style.alignItems = 'center';
    ov.style.justifyContent = 'center';
    ov.style.background = '#b00000'; // red background
    ov.style.touchAction = 'none';
    ov.style.cursor = 'grab';

    // logo element (center)
    const logo = document.createElement('img');
    logo.src = '/Android_KitKat-Logo.wine.png';
    logo.alt = 'KitKat';
    logo.style.width = '50vmin';
    logo.style.height = 'auto';
    logo.style.objectFit = 'contain';
    logo.style.userSelect = 'none';
    logo.style.transformOrigin = '50% 50%';
    logo.style.transition = 'transform 120ms linear';
    logo.style.willChange = 'transform';
    logo.draggable = false;

    // exit button
    const exitBtn = document.createElement('button');
    exitBtn.textContent = 'Exit';
    exitBtn.style.position = 'absolute';
    exitBtn.style.right = '12px';
    exitBtn.style.top = '12px';
    exitBtn.style.padding = '8px 12px';
    exitBtn.style.border = 'none';
    exitBtn.style.borderRadius = '6px';
    exitBtn.style.background = 'rgba(0,0,0,0.4)';
    exitBtn.style.color = '#fff';
    exitBtn.style.cursor = 'pointer';
    exitBtn.style.zIndex = '100010';

    ov.appendChild(logo);
    ov.appendChild(exitBtn);
    document.body.appendChild(ov);

    // spinning interaction: track pointer movement to rotate logo; when total rotation exceeds threshold, reveal mosaic
    let pointerId = null;
    let lastAngle = null;
    let totalRotation = 0;
    let revealed = false;

    function getCenter(el) {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    function angleBetween(cx, cy, x, y) {
        return Math.atan2(y - cy, x - cx) * 180 / Math.PI;
    }

    function onPointerDown(e) {
        if (pointerId !== null) return;
        pointerId = e.pointerId;
        const c = getCenter(logo);
        lastAngle = angleBetween(c.x, c.y, e.clientX, e.clientY);
        ov.setPointerCapture(pointerId);
        ov.style.cursor = 'grabbing';
        e.preventDefault();
    }

    function onPointerMove(e) {
        if (pointerId === null || e.pointerId !== pointerId) return;
        const c = getCenter(logo);
        const a = angleBetween(c.x, c.y, e.clientX, e.clientY);
        let delta = a - lastAngle;
        // normalize delta to [-180,180]
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        lastAngle = a;
        totalRotation += Math.abs(delta);
        // apply cumulative rotation to logo
        const current = (parseFloat(logo.dataset.rot) || 0) + delta;
        logo.dataset.rot = current;
        logo.style.transform = `rotate(${current}deg)`;
        // threshold to reveal: 720 degrees of cumulative rotation
        if (totalRotation >= 720 && !revealed) {
            revealMosaic(ov, logo);
            revealed = true;
            // release pointer interaction for a moment
            try { ov.releasePointerCapture(pointerId); } catch(e){}
            pointerId = null;
            lastAngle = null;
        }
        e.preventDefault();
    }

    function onPointerUp(e) {
        if (pointerId === null || e.pointerId !== pointerId) return;
        try { ov.releasePointerCapture(pointerId); } catch(e){}
        pointerId = null;
        lastAngle = null;
        ov.style.cursor = 'grab';
    }

    ov.addEventListener('pointerdown', onPointerDown, { passive: false });
    ov.addEventListener('pointermove', onPointerMove, { passive: false });
    ov.addEventListener('pointerup', onPointerUp, { passive: false });
    ov.addEventListener('pointercancel', onPointerUp, { passive: false });

    // exit button closes overlay
    exitBtn.addEventListener('click', () => {
        try { ov.remove(); } catch (e) {}
    });

    // allow ESC key to close
    function escHandler(ev) {
        if (ev.key === 'Escape') {
            try { ov.remove(); } catch (e) {}
            window.removeEventListener('keydown', escHandler);
        }
    }
    window.addEventListener('keydown', escHandler);
}

function revealMosaic(overlayEl, logoEl) {
    // Remove the logo and replace overlay with mosaic full-screen image, plus a dismiss button
    try {
        logoEl.remove();
    } catch (e) {}
    // set tiled background using the provided mosaic asset
    overlayEl.style.background = `url('/KitKat-Easter-egg.png') center center / cover no-repeat`;
    // optional subtle animation: fade in
    overlayEl.style.transition = 'opacity 320ms ease';
    overlayEl.style.opacity = '0';
    requestAnimationFrame(() => overlayEl.style.opacity = '1');

    // Add a label and close affordance if not present
    if (!overlayEl.querySelector('.egg-close')) {
        const btn = document.createElement('button');
        btn.className = 'egg-close';
        btn.textContent = 'Close';
        btn.style.position = 'absolute';
        btn.style.left = '12px';
        btn.style.top = '12px';
        btn.style.padding = '8px 12px';
        btn.style.border = 'none';
        btn.style.borderRadius = '6px';
        btn.style.background = 'rgba(0,0,0,0.45)';
        btn.style.color = '#fff';
        btn.style.cursor = 'pointer';
        overlayEl.appendChild(btn);
        btn.addEventListener('click', () => { try { overlayEl.remove(); } catch (e) {} });
    }
}

 // New: helper to close a KitKat easter-egg overlay (returns true if closed)
function closeKitkatEggIfOpen() {
    const ov = document.getElementById('kitkat-egg-overlay');
    if (ov) {
        try { ov.remove(); } catch (e) {}
        return true;
    }
    return false;
}

// New: closeSettings helper (returns to home)
function closeSettings() {
    const el = document.getElementById('settings-view');
    if (el) {
        // hide settings and clear its app-id and elevated z-index so other apps' stacking isn't affected
        el.classList.add('hidden-view');
        try {
            delete el.dataset.appId;
            el.style.zIndex = '0';
        } catch (e) {}
    }
    // ensure any elevated app z-indexes are reset and go home
    resetAppZIndexes();
    switchView('home');
}

 // New: ensure settings, browser, playstore and app-drawer are hidden on any generic switchView changes
 // This wrapper hides those overlay views when switching to other views (so Home truly shows only the home UI).
 (function watchViewForOverlayHide() {
     const origSwitch = switchView;
     window.switchView = function(viewName) {
         // When moving away from settings, browser, playstore or app drawer, explicitly hide their elements
         const hideIds = ['settings-view', 'browser-view', 'playstore-view', 'app-drawer-view'];
         if (viewName !== 'settings') {
             const s = document.getElementById('settings-view');
             if (s) s.classList.add('hidden-view');
         }
         // If going to home, ensure all overlays are hidden so browser/playstore/etc. don't remain visible
         if (viewName === 'home') {
             hideIds.forEach(id => {
                 const el = document.getElementById(id);
                 if (el) el.classList.add('hidden-view');
             });
             // show app drawer opener and google widget for home
             if (appDrawerOpener) appDrawerOpener.style.display = 'block';
             if (googleWidget) googleWidget.style.display = 'flex';
         } else {
             // For non-home targets ensure overlay-specific visibility is not forced here; original switchView will handle opening requested view.
             if (appDrawerOpener) appDrawerOpener.style.display = (viewName === 'home') ? 'block' : 'none';
             if (googleWidget) googleWidget.style.display = (viewName === 'home') ? 'flex' : 'none';
         }
 
         // call original
         origSwitch(viewName);
     };
 })();

// New: open internal playstore view
function openInternalPlayStore() {
    renderPlayStore();
    switchView('playstore'); // handled in switchView mapping (we must add mapping)
}

// New: open Photos gallery inside the in-app browser (simple local gallery)
function openPhotos() {
    // Build a simple gallery with a few local assets and fullscreen viewer on click
    const html = `<!doctype html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <style>
        :root{--bg:#0b0b0b;--panel:#111;--accent:#1a73e8}
        html,body{height:100%;margin:0;background:var(--bg);color:#fff;font-family:Arial,Helvetica,sans-serif}
        .top{height:56px;display:flex;align-items:center;gap:12px;padding:8px 12px;background:var(--panel);box-shadow:0 1px 0 rgba(255,255,255,0.03)}
        .top img{width:36px;height:36px;border-radius:6px;object-fit:cover}
        .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:12px}
        .thumb{width:100%;aspect-ratio:1/1;overflow:hidden;border-radius:8px;cursor:pointer;background:#222;display:block}
        .thumb img{width:100%;height:100%;object-fit:cover;display:block}
        .viewer{position:fixed;inset:0;background:rgba(0,0,0,0.95);display:flex;align-items:center;justify-content:center;z-index:9999;opacity:0;transition:opacity 180ms}
        .viewer.show{opacity:1}
        .viewer img{max-width:94vw;max-height:94vh;object-fit:contain;border-radius:6px}
        .close{position:absolute;right:14px;top:10px;background:rgba(0,0,0,0.5);color:#fff;border:none;padding:8px 10px;border-radius:6px;cursor:pointer}
      </style>
    </head>
    <body>
      <div class="top">
        <img src="/gallery_icon.png" alt="Photos">
        <div style="font-weight:600">Photos</div>
        <div style="flex:1"></div>
        <button id="done" style="background:none;border:none;color:#fff;cursor:pointer">Done</button>
      </div>
      <div class="grid" id="grid">
        <a class="thumb"><img src="/Macro_leave.jpg" alt="Photo 1"></a>
        <a class="thumb"><img src="/2641847.jpg" alt="Photo 2"></a>
        <a class="thumb"><img src="/android_frame.png" alt="Photo 3"></a>
        <a class="thumb"><img src="/android_googlewidget.png" alt="Photo 4"></a>
        <a class="thumb"><img src="/115-1156165_old-google-play-icon-png-transparent-png-removebg-preview.png" alt="Photo 5"></a>
        <a class="thumb"><img src="/KitKat-Easter-egg.png" alt="Photo 6"></a>
      </div>

      <div id="viewer" class="viewer" role="dialog" aria-hidden="true">
        <button class="close" id="closeBtn">Close</button>
        <img id="viewerImg" src="">
      </div>

      <script>
        (function(){
          const grid = document.getElementById('grid');
          const thumbs = Array.from(document.querySelectorAll('.thumb'));
          const viewer = document.getElementById('viewer');
          const viewerImg = document.getElementById('viewerImg');
          const closeBtn = document.getElementById('closeBtn');
          const done = document.getElementById('done');

          thumbs.forEach(t => {
            t.addEventListener('click', (e) => {
              const img = t.querySelector('img');
              if (!img) return;
              viewerImg.src = img.src;
              viewer.classList.add('show');
              viewer.setAttribute('aria-hidden', 'false');
            });
          });

          function closeView(){
            viewer.classList.remove('show');
            viewer.setAttribute('aria-hidden', 'true');
            viewerImg.src = '';
          }

          closeBtn.addEventListener('click', closeView);
          viewer.addEventListener('pointerdown', (ev) => {
            if (ev.target === viewer) closeView();
          });

          // Done posts message to parent so the host app can return home
          done.addEventListener('click', () => {
            parent.postMessage({ type: 'closeAppStub' }, '*');
          });

          // allow Escape to close viewer
          window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
              if (viewer.classList.contains('show')) closeView();
              else parent.postMessage({ type: 'closeAppStub' }, '*');
            }
          });
        })();
      </script>
    </body>
    </html>`;

    if (browserIframe) {
        try { browserIframe.srcdoc = html; } catch (e) { browserIframe.src = 'data:text/html;charset=utf-8,' + encodeURIComponent(html); }
    }
    switchView('browser');
}

 function openTimerApp() {
    const html = `<!doctype html>
    <html><head><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>
      :root{--bg:#000;--panel:#111;--accent:#e76f00}
      html,body{height:100%;margin:0;background:var(--bg);color:#fff;font-family:Arial,Helvetica,sans-serif}
      .top{height:56px;display:flex;align-items:center;gap:12px;padding:8px 12px;background:#0e0e0e}
      .top img{width:36px;height:36px;border-radius:6px;object-fit:contain}
      .main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:18px;gap:12px}
      .clockface{width:160px;height:160px;border-radius:8px;overflow:hidden;background:#111;display:flex;align-items:center;justify-content:center}
      .time{font-size:40px;font-weight:700;letter-spacing:1px}
      .controls{display:flex;gap:10px;margin-top:6px}
      .btn{padding:10px 14px;border-radius:8px;border:none;cursor:pointer;font-weight:700}
      .start{background:var(--accent);color:#fff}
      .stop{background:#b71c1c;color:#fff}
      .lap{background:#444;color:#fff}
      .preset-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
      .preset{background:#111;border:1px solid rgba(255,255,255,0.04);padding:8px 10px;border-radius:8px;cursor:pointer}
      .list{width:100%;max-width:420px;padding:8px;overflow:auto}
      .entry{display:flex;justify-content:space-between;padding:8px;border-radius:6px;background:rgba(255,255,255,0.02);margin-bottom:8px}
      .footer{width:100%;display:flex;justify-content:center;padding:10px}
    </style>
    </head><body>
    <div class="top"><img src="/019bcdb9-ab24-7000-938f-7404e8613c67.webp" alt="Clock"><div style="font-weight:600">Clock</div><div style="flex:1"></div><button id="done" style="background:none;border:none;color:#fff;cursor:pointer">Done</button></div>
    <div class="main">
      <div class="clockface"><div class="time" id="display">00:00:00</div></div>
      <div class="controls">
        <button id="start" class="btn start">Start</button>
        <button id="stop" class="btn stop" style="display:none">Stop</button>
        <button id="lap" class="btn lap">Lap</button>
      </div>
      <div class="preset-row" id="presets">
        <div class="preset" data-secs="60">1m</div>
        <div class="preset" data-secs="300">5m</div>
        <div class="preset" data-secs="600">10m</div>
        <div class="preset" data-secs="900">15m</div>
      </div>
      <div class="list" id="laps"></div>
    </div>
    <div class="footer"></div>
    <script>
      (function(){
        const display = document.getElementById('display');
        const startBtn = document.getElementById('start');
        const stopBtn = document.getElementById('stop');
        const lapBtn = document.getElementById('lap');
        const done = document.getElementById('done');
        const laps = document.getElementById('laps');
        const presets = document.getElementById('presets');
        let timer = null, startTs = 0, elapsed = 0, running = false;
        let presetRemaining = 0;

        function fmt(ms){
          const s = Math.floor(ms/1000);
          const hh = Math.floor(s/3600);
          const mm = Math.floor((s%3600)/60);
          const ss = s%60;
          return (hh>0? String(hh).padStart(2,'0')+':':'') + String(mm).padStart(2,'0') + ':' + String(ss).padStart(2,'0');
        }

        function update(){
          if (running) {
            const now = Date.now();
            const total = elapsed + (now - startTs);
            display.textContent = fmt(total + (presetRemaining>0? presetRemaining*1000:0));
          } else {
            display.textContent = fmt(elapsed + (presetRemaining>0? presetRemaining*1000:0));
          }
        }

        function tick(){
          update();
          timer = requestAnimationFrame(tick);
        }

        startBtn.addEventListener('click', ()=>{
          if (!running) {
            running = true;
            startTs = Date.now();
            startBtn.style.display = 'none';
            stopBtn.style.display = 'inline-block';
            tick();
          }
        });

        stopBtn.addEventListener('click', ()=>{
          if (running) {
            running = false;
            elapsed += Date.now() - startTs;
            startBtn.style.display = 'inline-block';
            stopBtn.style.display = 'none';
            if (timer) { cancelAnimationFrame(timer); timer = null; }
            update();
          }
        });

        lapBtn.addEventListener('click', ()=>{
          const now = fmt(elapsed + (running? (Date.now()-startTs):0) + (presetRemaining>0? presetRemaining*1000:0));
          const row = document.createElement('div');
          row.className = 'entry';
          row.innerHTML = '<div>Lap</div><div style="opacity:0.85">'+now+'</div>';
          laps.insertBefore(row, laps.firstChild);
        });

        presets.addEventListener('click', (ev)=>{
          const p = ev.target.closest('.preset');
          if (!p) return;
          presetRemaining = parseInt(p.dataset.secs || '0',10);
          // reset elapsed and running
          elapsed = 0; running = false;
          if (timer) { cancelAnimationFrame(timer); timer = null; }
          startBtn.style.display = 'inline-block';
          stopBtn.style.display = 'none';
          update();
        });

        done.addEventListener('click', ()=> parent.postMessage({ type: 'closeAppStub' }, '*'));

        // initialize display
        update();
      })();
    </script>
    </body></html>`;



    if (browserIframe) {
        try { browserIframe.srcdoc = html; } catch (e) { browserIframe.src = 'data:text/html;charset=utf-8,' + encodeURIComponent(html); }
    }
    switchView('browser');
}

 // Calendar app: render a month grid inside the calendar-view element
function openCalendarApp() {
    try {
        if (!calendarView) {
            // fallback to browser stub if calendar view missing
            openAppStub('Calendar', '/019c18ba-cdf0-73c9-8b11-71e797259bf3.jpg');
            return;
        }

        // Build month grid for current date
        const body = document.getElementById('calendar-body');
        if (!body) return;

        // Capture a stable "today" value so marking today's tile is reliable
        const today = new Date();
        let currentYear = today.getFullYear();
        let currentMonth = today.getMonth();

        // helper: first day of month and days in month
        function daysInMonth(y, m) {
            return new Date(y, m + 1, 0).getDate();
        }
        function firstWeekday(y, m) {
            return new Date(y, m, 1).getDay(); // 0=Sun
        }

        // create sheet
        const sheet = document.createElement('div');
        sheet.className = 'calendar-sheet';

        // month header with prev/next
        const hdr = document.createElement('div');
        hdr.className = 'month-header';
        const title = document.createElement('div');
        title.className = 'month-title';
        title.textContent = `${today.toLocaleString('en-US', { month: 'long' })} ${currentYear}`;
        const controls = document.createElement('div');
        controls.style.display = 'flex';
        controls.style.gap = '8px';

        const prevBtn = document.createElement('button');
        prevBtn.className = 'browser-btn';
        prevBtn.textContent = '◀';
        prevBtn.addEventListener('click', () => {
            // go to previous month
            const d = new Date(currentYear, currentMonth - 1, 1);
            currentYear = d.getFullYear();
            currentMonth = d.getMonth();
            openCalendarFor(currentYear, currentMonth);
        });

        const nextBtn = document.createElement('button');
        nextBtn.className = 'browser-btn';
        nextBtn.textContent = '▶';
        nextBtn.addEventListener('click', () => {
            const d = new Date(currentYear, currentMonth + 1, 1);
            currentYear = d.getFullYear();
            currentMonth = d.getMonth();
            openCalendarFor(currentYear, currentMonth);
        });

        controls.appendChild(prevBtn);
        controls.appendChild(nextBtn);

        hdr.appendChild(title);
        hdr.appendChild(controls);
        sheet.appendChild(hdr);

        // weekdays header
        const weekdays = document.createElement('div');
        weekdays.className = 'weekdays';
        const daysShort = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        daysShort.forEach(dn => {
            const el = document.createElement('div');
            el.textContent = dn;
            weekdays.appendChild(el);
        });
        sheet.appendChild(weekdays);

        // days grid
        const daysGrid = document.createElement('div');
        daysGrid.className = 'days';

        function populateDays(y, m) {
            daysGrid.innerHTML = '';
            const first = firstWeekday(y, m);
            const total = daysInMonth(y, m);
            // previous month's tail
            const prevDays = daysInMonth(y, m - 1);
            for (let i = 0; i < first; i++) {
                const dval = prevDays - (first - 1) + i;
                const d = document.createElement('div');
                d.className = 'day muted';
                d.textContent = dval;
                daysGrid.appendChild(d);
            }
            // current month
            for (let dnum = 1; dnum <= total; dnum++) {
                const d = document.createElement('div');
                d.className = 'day';
                // use the stable 'today' reference to mark current day
                if (dnum === today.getDate() && m === today.getMonth() && y === today.getFullYear()) {
                    d.classList.add('today');
                }
                const num = document.createElement('div');
                num.textContent = dnum;
                num.style.fontWeight = '600';
                d.appendChild(num);

                // sample old-feel event dot for 3rd day
                if (dnum === 3) {
                    const dot = document.createElement('div');
                    dot.className = 'event-dot';
                    d.appendChild(dot);
                }

                daysGrid.appendChild(d);
            }
            // next month's head to fill last row
            const cells = daysGrid.children.length;
            const toFill = (7 - (cells % 7)) % 7;
            for (let i = 1; i <= toFill; i++) {
                const d = document.createElement('div');
                d.className = 'day muted';
                d.textContent = i;
                daysGrid.appendChild(d);
            }
        }

        sheet.appendChild(daysGrid);

        // clear previous body and insert sheet
        body.innerHTML = '';
        body.appendChild(sheet);

        // initial populate for requested year/month (use stable currentMonth/currentYear)
        populateDays(currentYear, currentMonth);

        // wire close button
        const closeBtn = document.getElementById('calendar-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                switchView('home');
            });
        }

        // show the calendar view
        switchView('calendar');

        // internal helper to open a different month/year
        function openCalendarFor(y, m) {
            try {
                // update header and grid
                const d = new Date(y, m, 1);
                title.textContent = `${d.toLocaleString('en-US', { month: 'long' })} ${y}`;
                populateDays(y, m);
            } catch (e) {}
        }
    } catch (e) {
        console.warn('openCalendarApp failed', e);
        openAppStub('Calendar', '/019c18ba-cdf0-73c9-8b11-71e797259bf3.jpg');
    }
}

  // New: lightweight game stub overlay using browser view to show a small interactive stub
function openGameStub(action) {
    // Build different in-iframe game HTML for each supported action
    let html = '';
    if (action === 'open_snake') {
        html = `<!doctype html>
        <html><head><meta name="viewport" content="width=device-width,initial-scale=1">
        <style>html,body{height:100%;margin:0;background:#000;color:#fff;font-family:Arial,Helvetica,sans-serif}canvas{display:block;margin:0 auto;background:#0a0a0a;border-radius:6px;touch-action:none}#hud{display:flex;justify-content:space-between;padding:8px;color:#fff}</style>
        </head><body>
        <div id="hud"><div>Snake Retro</div><div id="score">Score:0</div></div>
        <canvas id="c" width="360" height="360"></canvas>
        <script>
        (function(){
          const canvas = document.getElementById('c'), ctx = canvas.getContext('2d');
          const grid = 18; const cols = canvas.width/grid|0, rows = canvas.height/grid|0;
          let snake = [{x:Math.floor(cols/2), y:Math.floor(rows/2)}];
          let dir = {x:1,y:0}, food = {}, score=0, tick=0;
          function placeFood(){ while(true){ food = {x:Math.floor(Math.random()*cols), y:Math.floor(Math.random()*rows)}; if(!snake.some(s=>s.x===food.x&&s.y===food.y)) break; } }
          function step(){
            tick++;
            if(tick%6!==0){ draw(); requestAnimationFrame(step); return; }
            const head = {x:snake[0].x+dir.x, y:snake[0].y+dir.y};
            // wrap edges
            head.x = (head.x+cols)%cols; head.y = (head.y+rows)%rows;
            // collision with self
            if(snake.some(s=>s.x===head.x&&s.y===head.y)){ gameOver(); return; }
            snake.unshift(head);
            if(head.x===food.x && head.y===food.y){ score++; document.getElementById('score').textContent='Score:'+score; placeFood(); }
            else snake.pop();
            draw();
            requestAnimationFrame(step);
          }
          function draw(){
            ctx.fillStyle='#000'; ctx.fillRect(0,0,canvas.width,canvas.height);
            // food
            ctx.fillStyle='#e53935'; ctx.fillRect(food.x*grid+2, food.y*grid+2, grid-4, grid-4);
            // snake
            ctx.fillStyle='#8bc34a';
            for(let i=0;i<snake.length;i++){ const s=snake[i]; ctx.fillRect(s.x*grid+1, s.y*grid+1, grid-2, grid-2); }
          }
          function gameOver(){ alert('Game over! Score:'+score); parent.postMessage({type:'closeAppStub'}, '*'); }
          placeFood();
          draw();
          step();
          // Input: keyboard
          window.addEventListener('keydown', (e)=> {
            if(e.key==='ArrowUp' && dir.y!==1){ dir={x:0,y:-1}; }
            if(e.key==='ArrowDown' && dir.y!==-1){ dir={x:0,y:1}; }
            if(e.key==='ArrowLeft' && dir.x!==1){ dir={x:-1,y:0}; }
            if(e.key==='ArrowRight' && dir.x!==-1){ dir={x:1,y:0}; }
          });
          // Touch controls: simple swipe detection
          let sx=0, sy=0;
          canvas.addEventListener('pointerdown',(e)=>{ sx=e.clientX; sy=e.clientY; canvas.setPointerCapture(e.pointerId); });
          canvas.addEventListener('pointerup',(e)=>{ const dx=e.clientX-sx, dy=e.clientY-sy; if(Math.abs(dx)>Math.abs(dy)){ if(dx>20 && dir.x!==-1) dir={x:1,y:0}; if(dx<-20 && dir.x!==1) dir={x:-1,y:0}; } else { if(dy>20 && dir.y!==-1) dir={x:0,y:1}; if(dy<-20 && dir.y!==1) dir={x:0,y:-1}; } });
        })();
        </script>
        </body></html>`;
    } else if (action === 'open_2048') {
        // minimal 2048 implementation (compact, keyboard + swipe)
        html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{height:100%;margin:0;background:#faf8ef;font-family:Arial,Helvetica,sans-serif;display:flex;align-items:center;justify-content:center}#game{width:340px;padding:20px;background:#bbada0;border-radius:8px;color:#fff}#grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;background:transparent;padding:10px} .cell{height:72px;border-radius:6px;background:rgba(238,228,218,0.35);display:flex;align-items:center;justify-content:center;font-weight:600;font-size:24px;color:#776e65}</style></head><body><div id="game"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><div style="font-weight:700;color:#f9f6f2">2048</div><div id="score">0</div></div><div id="grid"></div></div><script>
        (function(){
          const gridEl=document.getElementById('grid'), scoreEl=document.getElementById('score');
          let board = Array.from({length:16},()=>0), score=0;
          function draw(){ gridEl.innerHTML=''; board.forEach(v=>{ const c=document.createElement('div'); c.className='cell'; c.textContent = v?v:''; gridEl.appendChild(c); }); scoreEl.textContent=score; }
          function addRandom(){ const empty = board.map((v,i)=>v===0?i:-1).filter(i=>i>=0); if(!empty.length) return; board[empty[Math.floor(Math.random()*empty.length)]] = Math.random()<0.9?2:4; }
          function rotate(){ // rotate 4x4 clockwise
            const out = Array(16).fill(0);
            for(let r=0;r<4;r++) for(let c=0;c<4;c++) out[c*4 + (3-r)] = board[r*4 + c];
            board = out;
          }
          function slideCombineRow(row){
            const vals = row.filter(v=>v), out=[]; for(let i=0;i<vals.length;i++){ if(vals[i]===vals[i+1]){ out.push(vals[i]*2); score+=vals[i]*2; i++; } else out.push(vals[i]); } while(out.length<4) out.push(0); return out;
          }
          function moveLeft(){
            let changed=false;
            for(let r=0;r<4;r++){
              const row = board.slice(r*4,r*4+4);
              const merged = slideCombineRow(row);
              for(let c=0;c<4;c++){ if(board[r*4+c]!==merged[c]) changed=true; board[r*4+c]=merged[c]; }
            }
            if(changed) { addRandom(); draw(); checkEnd(); }
          }
          function moveRight(){ board.reverse(); moveLeft(); board.reverse(); }
          function moveUp(){ rotate(); moveLeft(); rotate(); rotate(); rotate(); }
          function moveDown(){ rotate(); rotate(); rotate(); moveLeft(); rotate(); }
          function checkEnd(){ if(board.some(v=>v===2048)){ setTimeout(()=>alert('You win! Score:'+score),50); } if(board.every(v=>v!==0)){ // naive lose: no merges
            let canMerge=false; for(let r=0;r<4;r++) for(let c=0;c<4;c++){ const v=board[r*4+c]; if((c<3 && board[r*4+c+1]===v)||(r<3 && board[(r+1)*4+c]===v)) canMerge=true; } if(!canMerge) { setTimeout(()=>{ alert('Game over! Score:'+score); parent.postMessage({type:'closeAppStub'}, '*'); },50); }
          } }
          // setup
          addRandom(); addRandom(); draw();
          window.addEventListener('keydown',(e)=>{ if(e.key.includes('Arrow')){ e.preventDefault(); if(e.key==='ArrowLeft') moveLeft(); if(e.key==='ArrowRight') moveRight(); if(e.key==='ArrowUp') moveUp(); if(e.key==='ArrowDown') moveDown(); }});
          // touch swipe
          let sx=0, sy=0;
          document.addEventListener('pointerdown',(e)=>{ sx=e.clientX; sy=e.clientY; });
          document.addEventListener('pointerup',(e)=>{ const dx=e.clientX-sx, dy=e.clientY-sy; if(Math.abs(dx)>Math.abs(dy)){ if(dx>30) moveRight(); else if(dx<-30) moveLeft(); } else { if(dy>30) moveDown(); else if(dy<-30) moveUp(); } });
        })();
        </script></body></html>`;
    } else if (action === 'open_tetris') {
        // Very compact playable falling-block demo (simple single block rotation & line clear)
        html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{height:100%;margin:0;background:#111;color:#fff;font-family:Arial,Helvetica,sans-serif;display:flex;align-items:center;justify-content:center}canvas{background:#07202b;border-radius:6px}</style></head><body><canvas id="t" width="220" height="440"></canvas><script>
        (function(){
          const cvs=document.getElementById('t'), ctx=cvs.getContext('2d');
          const cols=10, rows=20, sz=22;
          const board = Array.from({length:rows},()=>Array(cols).fill(0));
          const pieces = {
            I:[[1,1,1,1]],
            O:[[2,2],[2,2]],
            T:[[0,3,0],[3,3,3]],
            S:[[0,4,4],[4,4,0]],
            Z:[[5,5,0],[0,5,5]],
            J:[[6,0,0],[6,6,6]],
            L:[[0,0,7],[7,7,7]]
          };
          const keys = {37:'left',39:'right',40:'down',38:'rotate'};
          function randPiece(){ const k=Object.keys(pieces)[Math.floor(Math.random()*7)]; return {shape:pieces[k].map(r=>r.slice()), x:Math.floor((cols - pieces[k][0].length)/2), y:0}; }
          let cur=randPiece(), drop=0, speed=30, score=0;
          function draw(){
            ctx.clearRect(0,0,cvs.width,cvs.height);
            // board
            for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) if(board[r][c]){ ctx.fillStyle=['#000','#9c27b0','#fdd835','#ff7043','#8bc34a','#03a9f4','#e91e63','#ffc107'][board[r][c]]; ctx.fillRect(c*sz, r*sz, sz-2, sz-2); }
            // current
            for(let r=0;r<cur.shape.length;r++) for(let c=0;c<cur.shape[r].length;c++) if(cur.shape[r][c]){ ctx.fillStyle=['#000','#9c27b0','#fdd835','#ff7043','#8bc34a','#03a9f4','#e91e63','#ffc107'][cur.shape[r][c]]; ctx.fillRect((cur.x+c)*sz, (cur.y+r)*sz, sz-2, sz-2); }
          }
          function collide(nx,ny,shape){
            for(let r=0;r<shape.length;r++) for(let c=0;c<shape[r].length;c++) if(shape[r][c]){
              const x=nx+c,y=ny+r;
              if(x<0||x>=cols||y>=rows) return true;
              if(y>=0 && board[y][x]) return true;
            }
            return false;
          }
          function merge(){ for(let r=0;r<cur.shape.length;r++) for(let c=0;c<cur.shape[r].length;c++) if(cur.shape[r][c]){ if(cur.y+r>=0) board[cur.y+r][cur.x+c]=cur.shape[r][c]; } }
          function clearLines(){ for(let r=rows-1;r>=0;r--){ if(board[r].every(v=>v)){ board.splice(r,1); board.unshift(Array(cols).fill(0)); score+=100; r++; } } }
          function rotateShape(s){ const h=s.length,w=s[0].length; const out = Array.from({length:w},()=>Array(h).fill(0)); for(let i=0;i<h;i++) for(let j=0;j<w;j++) out[j][h-1-i]=s[i][j]; return out; }
          function step(){
            drop++;
            if(drop>=speed){ if(!collide(cur.x,cur.y+1,cur.shape)){ cur.y++; } else { merge(); clearLines(); cur=randPiece(); if(collide(cur.x,cur.y,cur.shape)){ alert('Game over! Score:'+score); parent.postMessage({type:'closeAppStub'}, '*'); return; } } drop=0; }
            draw(); requestAnimationFrame(step);
          }
          window.addEventListener('keydown',(e)=>{ const k=keys[e.keyCode]; if(!k) return; e.preventDefault(); if(k==='left' && !collide(cur.x-1,cur.y,cur.shape)) cur.x--; if(k==='right' && !collide(cur.x+1,cur.y,cur.shape)) cur.x++; if(k==='down' && !collide(cur.x,cur.y+1,cur.shape)) cur.y++; if(k==='rotate'){ const r=rotateShape(cur.shape); if(!collide(cur.x,cur.y,r)) cur.shape=r; } });
          // basic touch: left/right tap, swipe down
          let sx=0, sy=0;
          cvs.addEventListener('pointerdown', (e)=>{ sx=e.clientX; sy=e.clientY; cvs.setPointerCapture(e.pointerId); });
          cvs.addEventListener('pointerup', (e)=>{ const dx=e.clientX-sx, dy=e.clientY-sy; if(Math.abs(dx)>Math.abs(dy)){ if(dx>30 && !collide(cur.x+1,cur.y,cur.shape)) cur.x++; if(dx<-30 && !collide(cur.x-1,cur.y,cur.shape)) cur.x--; } else { if(dy>30 && !collide(cur.x,cur.y+1,cur.shape)) cur.y++; if(dy<-30){ const r=rotateShape(cur.shape); if(!collide(cur.x,cur.y,r)) cur.shape=r; } } });
          step();
        })();
        </script></body></html>`;
    } else {
        html = `<html><body><p>Unknown game</p></body></html>`;
    }

    if (browserIframe) {
        try {
            browserIframe.srcdoc = html;
        } catch (e) {
            browserIframe.src = 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
        }
    }
    switchView('browser');
}

 // New: generic full-screen app stub (used by non-game apps so they cover whole screen)
function openAppStub(title, icon) {
    const html = `
      <!doctype html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <style>
          body{margin:0;font-family:Arial,Helvetica,sans-serif;background:#111;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;height:100vh}
          header{height:56px;width:100%;display:flex;align-items:center;gap:12px;padding:8px 12px;background:#0e0e0e;border-bottom:1px solid rgba(255,255,255,0.04)}
          header img{width:40px;height:40px;object-fit:contain;border-radius:6px}
          main{flex:1;display:flex;align-items:center;justify-content:center;padding:20px}
          .card{background:rgba(255,255,255,0.03);padding:18px;border-radius:10px;text-align:center}
          button{margin-top:12px;padding:10px 14px;border-radius:8px;border:none;background:#1a73e8;color:#fff}
        </style>
      </head>
      <body>
        <header>
          <img src="${icon}" alt="${title}">
          <div style="font-weight:600">${title}</div>
        </header>
        <main>
          <div class="card">
            <div style="font-size:18px;font-weight:500">${title}</div>
            <div style="opacity:.85;margin-top:8px">This is a full-screen app stub. Use the system back/home buttons to return.</div>
            <button id="close">Close</button>
          </div>
        </main>
        <script>
          document.getElementById('close').addEventListener('click', ()=> {
            parent.postMessage({ type: 'closeAppStub' }, '*');
          });
        </script>
      </body>
      </html>
    `;
    if (browserIframe) {
        try { browserIframe.srcdoc = html; } catch (e) { browserIframe.src = 'data:text/html;charset=utf-8,' + encodeURIComponent(html); }
    }
    switchView('browser');
}

// New: Camera app implementation that requests getUserMedia and provides live preview + capture
function openCameraApp() {
    const html = `<!doctype html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <style>
        html,body{height:100%;margin:0;background:#000;color:#fff;font-family:Arial,Helvetica,sans-serif;display:flex;flex-direction:column}
        .top{height:56px;display:flex;align-items:center;padding:8px 12px;background:#0e0e0e}
        .top img{width:36px;height:36px;border-radius:6px;object-fit:contain}
        .view{flex:1;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}
        video{width:100%;height:100%;object-fit:cover;background:#000}
        .controls{position:absolute;right:12px;bottom:20px;display:flex;gap:10px;align-items:center}
        .btn{background:rgba(255,255,255,0.08);border:none;color:#fff;padding:10px 12px;border-radius:8px;cursor:pointer;font-weight:600}
        .shutter{width:72px;height:72px;border-radius:50%;background:#fff;border:6px solid rgba(255,255,255,0.16);display:flex;align-items:center;justify-content:center}
        .shutter .inner{width:46px;height:46px;border-radius:50%;background:#e73e3e}
        .thumb{position:absolute;left:12px;bottom:20px;width:64px;height:64px;border-radius:8px;overflow:hidden;background:#111;border:2px solid rgba(255,255,255,0.06)}
        .thumb img{width:100%;height:100%;object-fit:cover;display:block}
      </style>
    </head>
    <body>
      <div class="top"><img src="/camera.png" alt="Camera"><div style="font-weight:600;margin-left:10px">Camera</div><div style="flex:1"></div><button id="done" class="btn" style="background:none;border:0;color:#fff">Done</button></div>
      <div class="view">
        <video id="cam" autoplay playsinline></video>
        <div class="thumb" id="thumb" aria-hidden="true" style="display:none"><img id="thumbimg" src=""></div>
        <div class="controls">
          <button id="flip" class="btn">Flip</button>
          <button id="shutter" class="shutter" title="Capture"><span class="inner"></span></button>
        </div>
      </div>
      <script>
        (function(){
          const video = document.getElementById('cam');
          const shutter = document.getElementById('shutter');
          const done = document.getElementById('done');
          const flip = document.getElementById('flip');
          const thumb = document.getElementById('thumb');
          const thumbimg = document.getElementById('thumbimg');
          let stream = null;
          let useFacing = 'environment'; // prefer rear camera
          let trackSettings = null;

          async function startCamera() {
            try {
              if (stream) {
                stream.getTracks().forEach(t=>t.stop());
                stream = null;
              }
              const constraints = {
                video: { facingMode: { ideal: useFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
                audio: false
              };
              stream = await navigator.mediaDevices.getUserMedia(constraints);
              video.srcObject = stream;
              const [t] = stream.getVideoTracks();
              trackSettings = t.getSettings ? t.getSettings() : null;
            } catch (err) {
              // permission denied or no camera
              parent.ErrorPopupToast('Unable to access camera. Permission denied or no camera available.');
            }
          }

          shutter.addEventListener('click', ()=> {
            try {
              const w = video.videoWidth, h = video.videoHeight;
              const c = document.createElement('canvas');
              c.width = w; c.height = h;
              const ctx = c.getContext('2d');
              ctx.drawImage(video, 0, 0, w, h);
              const data = c.toDataURL('image/png');
              // show thumbnail
              thumbimg.src = data;
              thumb.style.display = 'block';
              // also save to indexed DB/localStorage? we keep it ephemeral and postMessage to parent for now
              parent.postMessage({ type: 'cameraCapture', data }, '*');
            } catch (e) {
              console.warn('Capture failed', e);
            }
          });

          flip.addEventListener('click', () => {
            useFacing = (useFacing === 'environment') ? 'user' : 'environment';
            startCamera();
          });

          done.addEventListener('click', () => {
            // stop camera tracks then close
            if (stream) stream.getTracks().forEach(t=>t.stop());
            parent.postMessage({ type: 'closeAppStub' }, '*');
          });

          // Start camera immediately
          startCamera();

          // Cleanup on unload
          window.addEventListener('beforeunload', ()=> { if (stream) stream.getTracks().forEach(t=>t.stop()); });

        })();
      </script>
    </body>
    </html>`;

    if (browserIframe) {
        try { browserIframe.srcdoc = html; } catch (e) { browserIframe.src = 'data:text/html;charset=utf-8,' + encodeURIComponent(html); }
    }
    switchView('browser');
}

// KitKat-style phone dialer, modeled on the supplied reference.
function openPhoneApp() {
    const html = `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}html,body{height:100%;margin:0;background:#02060a;color:#f4f7f9;font-family:Roboto,Arial,sans-serif;overflow:hidden}.app{height:100%;display:flex;flex-direction:column;background:#02060a;position:relative}.history{height:41%;min-height:175px;display:flex;flex-direction:column;overflow:hidden}.history-title{height:42px;flex:none;display:flex;align-items:center;padding:0 20px;color:#56c7e8;font-size:14px;font-weight:600;text-transform:uppercase;border-bottom:2px solid #48b9db;letter-spacing:.15px}.rows{overflow:auto;flex:1}.row{height:46px;display:flex;align-items:center;padding:0 9px;gap:8px;border-bottom:1px solid rgba(255,255,255,.025);cursor:pointer}.avatar{width:31px;height:31px;flex:none;background:#34383b;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#ddd;font-size:13px;font-weight:600}.avatar img{width:100%;height:100%;object-fit:cover}.call-meta{min-width:0;flex:1}.person{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#f4f4f4}.call-sub{font-size:11px;color:#88949c;margin-top:2px}.incoming{color:#53bfe2;font-size:13px;margin-right:4px}.number{font-size:12px;color:#d6d8da;white-space:nowrap}.display{height:36px;flex:none;display:flex;align-items:center;justify-content:center;color:#f1f4f5;font-size:22px;letter-spacing:1.5px;position:relative}.display.empty{color:transparent}.erase{position:absolute;right:17px;top:0;height:36px;background:none;border:0;color:#9aa5aa;font-size:21px;padding:0 6px;display:none}.keys{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(4,1fr);padding:0 9px 4px}.key{border:0;background:none;color:#58c4e5;font-size:36px;font-weight:300;display:flex;flex-direction:column;justify-content:center;align-items:center;line-height:1;min-height:0}.key small{color:#bac4c9;font-size:9px;letter-spacing:.5px;height:11px;margin-top:2px;font-weight:400}.key:active{background:rgba(85,199,231,.12);border-radius:50%}.key span{font-size:34px}.toolbar{height:57px;flex:none;background:#36b2df;display:flex;align-items:center;justify-content:space-between;padding:0 13px;color:white}.tool{border:0;background:none;color:white;height:100%;display:flex;align-items:center;justify-content:center;cursor:pointer}.keypad-icon{display:grid;grid-template-columns:repeat(3,4px);gap:3px}.keypad-icon i{width:4px;height:4px;border-radius:1px;background:#e9f8fd}.call-btn{font-size:39px;line-height:1;transform:rotate(-15deg);text-shadow:0 1px 1px #2388ad}.dots{font-size:24px;line-height:1;font-weight:700;letter-spacing:1px;writing-mode:vertical-rl}.menu{position:absolute;right:5px;bottom:60px;background:#292929;color:#eee;min-width:174px;border:1px solid #414141;box-shadow:0 8px 22px #000a;display:none;z-index:5}.menu button{display:block;width:100%;height:48px;text-align:left;padding:0 17px;border:0;background:#292929;color:#eee;font-size:14px}.menu button:active{background:#353535;color:#55c7e4}.toast{position:absolute;bottom:66px;left:50%;transform:translateX(-50%);background:#30363a;color:#fff;padding:9px 15px;border-radius:2px;font-size:13px;white-space:nowrap;display:none;z-index:6}.modal-shade{position:absolute;inset:0;background:rgba(0,0,0,.76);backdrop-filter:blur(1px);display:none;align-items:center;justify-content:center;padding:20px;z-index:8}.modal{width:min(100%,330px);background:#262626;color:#eee;border:1px solid #414141;border-radius:2px;padding:0 18px 10px;box-shadow:0 12px 32px #000b}.modal h2{font-size:17px;font-weight:500;color:#58c9e8;margin:0 -18px 12px;padding:15px 18px 11px;border-bottom:2px solid #46c3e3}.field{width:100%;height:39px;border:0;border-bottom:1px solid #777;background:transparent;color:#f4f4f4;margin:3px 0 12px;font-size:15px;outline:none}.field::placeholder{color:#aaa}.photo-line{display:flex;align-items:center;gap:12px;margin:4px 0 14px}.photo-preview{width:54px;height:54px;border-radius:50%;background:#3a3a3a;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#b8b8b8;font-size:24px}.photo-preview img{width:100%;height:100%;object-fit:cover}.photo-pick{font-size:14px;color:#57c7e5}.modal-actions{display:flex;justify-content:flex-end;gap:20px;margin:8px -18px 0;padding:8px 14px 0;border-top:1px solid #414141}.modal-actions button{border:0;background:none;color:#58c9e8;font-weight:600;padding:9px 4px}.modal-actions button:active{color:#fff}.hidden-file{display:none}.call-screen{position:absolute;inset:0;z-index:7;background:#000;display:none;flex-direction:column;color:#f4f4f4}.call-number{height:10%;min-height:52px;background:#111;display:flex;align-items:center;padding:0 6%;font-size:clamp(18px,4vw,23px);letter-spacing:.2px}.call-state{height:6%;min-height:32px;flex:none;background:#31768f;display:flex;align-items:center;justify-content:flex-end;padding:0 7%;font-size:14px}.call-person{flex:1;min-height:0;background:#292929;display:flex;align-items:center;justify-content:center;overflow:hidden}.silhouette{position:relative;width:72%;height:100%;max-width:370px}.silhouette:before{content:"";position:absolute;width:min(50vw,300px);aspect-ratio:1;border-radius:50%;background:#3d3d3d;left:50%;top:5%;transform:translateX(-50%)}.silhouette:after{content:"";position:absolute;width:100%;height:35%;bottom:-4%;left:0;background:#3d3d3d;border-radius:50% 50% 0 0}.end-call{height:12%;min-height:58px;flex:none;background:#fa2026;border:0;color:white;display:flex;align-items:center;justify-content:center}.end-call svg{width:39px;height:39px;fill:white}.call-controls{height:14%;min-height:60px;flex:none;background:#000;display:grid;grid-template-columns:repeat(5,1fr);align-items:center}.call-control{border:0;background:none;color:#dedede;height:100%;display:flex;align-items:center;justify-content:center}.call-control svg{width:27px;height:27px;fill:currentColor}.call-control span{font-size:23px;line-height:1;color:currentColor}.grid-icon{font-size:27px!important}.call-control.active{color:#39b9df}
</style></head><body><main class="app">
<section class="history"><div class="history-title">CALL LOG</div><div class="rows" id="rows"></div></section>
<div class="display empty" id="display"><span id="digits"> </span><button class="erase" id="erase" aria-label="Delete last digit">⌫</button></div>
<div class="keys" id="keys"><button class="key" data-digit="1"><span>1</span><small></small></button><button class="key" data-digit="2"><span>2</span><small>ABC</small></button><button class="key" data-digit="3"><span>3</span><small>DEF</small></button><button class="key" data-digit="4"><span>4</span><small>GHI</small></button><button class="key" data-digit="5"><span>5</span><small>JKL</small></button><button class="key" data-digit="6"><span>6</span><small>MNO</small></button><button class="key" data-digit="7"><span>7</span><small>PQRS</small></button><button class="key" data-digit="8"><span>8</span><small>TUV</small></button><button class="key" data-digit="9"><span>9</span><small>WXYZ</small></button><button class="key" data-digit="*"><span>*</span><small></small></button><button class="key" data-digit="0"><span>0</span><small>+</small></button><button class="key" data-digit="#"><span>#</span><small></small></button></div>
<footer class="toolbar"><button class="tool" id="showPad" aria-label="Keypad"><span class="keypad-icon"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span></button><button class="tool call-btn" id="call" aria-label="Call">☎</button><button class="tool dots" id="more" aria-label="More options">⋮</button></footer>
<div class="menu" id="menu"><button id="saveContact">Create new contact</button></div><div class="toast" id="toast"></div>
<div class="modal-shade" id="shade"><form class="modal" id="contactForm"><h2>Create contact</h2><input id="contactName" class="field" placeholder="Name" autocomplete="off" required><input id="contactNumber" class="field" placeholder="Phone" inputmode="tel" required><div class="photo-line"><div class="photo-preview" id="photoPreview">＋</div><label class="photo-pick" for="photoFile">Add a photo</label><input class="hidden-file" id="photoFile" type="file" accept="image/*"></div><div class="modal-actions"><button type="button" id="cancel">CANCEL</button><button type="submit">SAVE</button></div></form></div>
<div class="call-screen" id="callScreen" aria-label="Calling"><div class="call-number" id="callNumber"></div><div class="call-state">Calling</div><div class="call-person"><div class="silhouette" aria-hidden="true"></div></div><button class="end-call" id="endCall" aria-label="End call"><svg viewBox="0 0 24 24"><path d="M12 9c-1.6 0-3.1.2-4.5.6v3.1c0 .4-.2.8-.6.9l-2.4 1c-.4.2-.9 0-1.1-.3l-1.8-2.7c-.2-.4-.2-.9.2-1.2C5 8.2 8.4 7 12 7s7 1.2 9.2 3.4c.3.3.4.8.2 1.2l-1.8 2.7c-.3.4-.7.5-1.1.3l-2.4-1c-.4-.2-.6-.5-.6-.9v-3.1c-1.4-.4-2.9-.6-4.5-.6z"/></svg></button><div class="call-controls"><button class="call-control" aria-label="Keypad"><span class="grid-icon">▦</span></button><button class="call-control" aria-label="Speaker"><span>◖</span></button><button class="call-control" aria-label="Mute"><span>♩̸</span></button><button class="call-control" aria-label="Hold"><span>Ⅱ</span></button><button class="call-control" aria-label="Add contact"><span>♟＋</span></button></div></div>
</main><script>(function(){
const rows=document.getElementById('rows'),display=document.getElementById('display'),digits=document.getElementById('digits'),erase=document.getElementById('erase'),menu=document.getElementById('menu'),shade=document.getElementById('shade');let value='';let photo='';
let contacts=[];try{contacts=JSON.parse(localStorage.getItem('dialer_contacts')||'[]')}catch(e){}
const calls=[{number:'(555) 010-0141',when:'1 hour ago',initial:'M'},{number:'(555) 010-0141',when:'1 hour ago',initial:'M'},{number:'(555) 010-0141',when:'3 hours ago',initial:'M'},{number:'(555) 010-0141',when:'3 hours ago',initial:'M'},{number:'(555) 010-0142',when:'4 hours ago',initial:'F'}];
function labelFor(n){const c=contacts.find(x=>x.number.replace(/\s/g,'')===n.replace(/\s/g,''));return c}
function render(){rows.innerHTML='';calls.forEach((item)=>{const contact=labelFor(item.number);const row=document.createElement('div');row.className='row';const avatar=document.createElement('div');avatar.className='avatar';if(contact&&contact.photo){const img=document.createElement('img');img.src=contact.photo;avatar.appendChild(img)}else avatar.textContent=contact?contact.name.charAt(0).toUpperCase():item.initial;const info=document.createElement('div');info.className='call-meta';const name=document.createElement('div');name.className='person';name.textContent=contact?contact.name:item.number;const sub=document.createElement('div');sub.className='call-sub';sub.innerHTML='<span class="incoming">↙</span> '+item.when;info.append(name,sub);const number=document.createElement('div');number.className='number';number.textContent=item.number;row.append(avatar,info,number);row.addEventListener('click',()=>setValue(item.number));rows.appendChild(row)})}
function setValue(v){value=v;digits.textContent=v||' ';display.classList.toggle('empty',!v);erase.style.display=v?'block':'none'}
document.getElementById('keys').addEventListener('click',e=>{const key=e.target.closest('[data-digit]');if(key)setValue(value+key.dataset.digit)});erase.addEventListener('click',()=>setValue(value.slice(0,-1)));document.getElementById('showPad').addEventListener('click',()=>document.getElementById('keys').scrollIntoView({block:'nearest'}));
const callScreen=document.getElementById('callScreen');document.getElementById('call').addEventListener('click',()=>{if(!value)return;document.getElementById('callNumber').textContent=value;callScreen.style.display='flex'});document.getElementById('endCall').addEventListener('click',()=>{callScreen.style.display='none';calls.unshift({number:value,when:'just now',initial:'?'});render()});document.querySelectorAll('.call-control').forEach((button,i)=>{if(i<4)button.addEventListener('click',()=>button.classList.toggle('active'))});
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.style.display='none',2100)}
document.getElementById('more').addEventListener('click',()=>menu.style.display=menu.style.display==='block'?'none':'block');document.addEventListener('click',e=>{if(!e.target.closest('#more')&&!e.target.closest('#menu'))menu.style.display='none'});
document.getElementById('saveContact').addEventListener('click',()=>{menu.style.display='none';document.getElementById('contactName').value='';document.getElementById('contactNumber').value=value;photo='';document.getElementById('photoPreview').textContent='＋';document.getElementById('photoPreview').innerHTML='＋';shade.style.display='flex';document.getElementById('contactName').focus()});document.getElementById('cancel').addEventListener('click',()=>shade.style.display='none');document.getElementById('photoFile').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{const image=new Image();image.onload=()=>{const canvas=document.createElement('canvas'),scale=Math.min(1,240/Math.max(image.width,image.height));canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);photo=canvas.toDataURL('image/jpeg',.82);document.getElementById('photoPreview').innerHTML='<img src="'+photo+'" alt="Contact photo">'};image.src=reader.result};reader.readAsDataURL(f)});
document.getElementById('contactForm').addEventListener('submit',e=>{e.preventDefault();const contact={name:document.getElementById('contactName').value.trim(),number:document.getElementById('contactNumber').value.trim(),photo};contacts=contacts.filter(c=>c.number!==contact.number);contacts.push(contact);try{localStorage.setItem('dialer_contacts',JSON.stringify(contacts))}catch(err){toast('Could not save contact image')}calls.unshift({number:contact.number,when:'just now',initial:contact.name.charAt(0).toUpperCase()});render();shade.style.display='none';setValue(contact.number);toast('Contact saved')});render();
})();</script></body></html>`;
    if (browserIframe) {
        try { browserIframe.srcdoc = html; } catch (e) { browserIframe.src = 'data:text/html;charset=utf-8,' + encodeURIComponent(html); }
    }
    switchView('browser');
}

// Keep alert content and OK acknowledgement, while rendering it in the Android dialog style.
window.ErrorPopupToast = function(message) {
    const overlay = document.getElementById('system-alert');
    const text = document.getElementById('system-alert-message');
    const ok = document.getElementById('system-alert-ok');
    if (!overlay || !text || !ok) return;
    text.textContent = String(message ?? '');
    overlay.setAttribute('aria-hidden', 'false');
    ok.focus();
    const close = () => { overlay.setAttribute('aria-hidden', 'true'); ok.removeEventListener('click', close); };
    ok.addEventListener('click', close);
    overlay.onclick = event => { if (event.target === overlay) close(); };
};
window.alert = window.ErrorPopupToast;
if (browserIframe) browserIframe.addEventListener('load', () => {
    try {
        if (browserIframe.hasAttribute('srcdoc')) browserIframe.contentWindow.alert = message => window.ErrorPopupToast(message);
    } catch (e) {}
});

/* Fatal error handling: when a real fatal runtime error occurs, clear UI and show centered IMG_0690.png */
function showFatalOverlay() {
    try {
        // Remove page content and render a minimal black screen with the fatal image
        // Create overlay if missing
        let overlay = document.getElementById('fatal-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'fatal-overlay';
            overlay.setAttribute('aria-hidden', 'false');
            const img = document.createElement('img');
            img.id = 'fatal-img';
            img.src = '/IMG_0690.png';
            img.alt = 'Fatal';
            overlay.appendChild(img);
            document.body.innerHTML = '';
            document.body.appendChild(overlay);
        } else {
            // ensure it's the only visible element
            document.body.innerHTML = '';
            overlay.setAttribute('aria-hidden', 'false');
            document.body.appendChild(overlay);
        }
        // Force high z-order and remove any inline styles that might show other UI
        overlay.style.display = 'flex';
        overlay.style.zIndex = '100000';
    } catch (e) {
        // As a last resort, attempt to replace the entire document
        try {
            document.documentElement.innerHTML = '<body style="margin:0;background:#000;display:flex;align-items:center;justify-content:center;"><img src="/IMG_0690.png" alt="Fatal" style="max-width:40vw;max-height:40vh;"></body>';
        } catch (err) {
            // nothing else we can do
            console.error('Fatal overlay failed fallback', err);
        }
    }
}

/* Downloads app + helpers
   - openDownloads(): switches to the downloads view and renders stored items
   - renderDownloads(): reads persisted "sim_downloads_list" and populates the downloads UI
   - global message listener: captures camera captures posted from the camera iframe and records them as downloads
*/
function openDownloads() {
    try {
        renderDownloads();
        switchView('downloads');
    } catch (e) {
        console.warn('openDownloads failed', e);
    }
}

function renderDownloads() {
    try {
        const container = downloadsList;
        if (!container) return;
        container.innerHTML = '';

        let items = [];
        try {
            const raw = localStorage.getItem('sim_downloads_list');
            if (raw) items = JSON.parse(raw);
        } catch (e) { items = []; }

        if (!items || items.length === 0) {
            const p = document.createElement('div');
            p.textContent = 'No downloads';
            p.style.padding = '12px';
            p.style.opacity = '0.85';
            container.appendChild(p);
            return;
        }

        // Render each download item (most recent first)
        items.slice().reverse().forEach((it, idx) => {
            const row = document.createElement('div');
            row.style.display = 'flex';
            row.style.gap = '10px';
            row.style.alignItems = 'center';
            row.style.padding = '8px';
            row.style.borderRadius = '8px';
            row.style.marginBottom = '8px';
            row.style.background = 'rgba(255,255,255,0.03)';
            row.style.color = '#fff';

            const thumb = document.createElement('div');
            thumb.style.width = '64px';
            thumb.style.height = '64px';
            thumb.style.borderRadius = '6px';
            thumb.style.overflow = 'hidden';
            thumb.style.background = '#111';
            const img = document.createElement('img');
            img.src = it.data || it.url || '';
            img.alt = it.name || 'Download';
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.objectFit = 'cover';
            img.draggable = false;
            thumb.appendChild(img);

            const meta = document.createElement('div');
            meta.style.flex = '1';
            const title = document.createElement('div');
            title.textContent = it.name || (it.url ? it.url.split('/').pop() : 'Capture');
            title.style.fontWeight = '600';
            const sub = document.createElement('div');
            sub.textContent = it.date ? new Date(it.date).toLocaleString() : '';
            sub.style.fontSize = '13px';
            sub.style.opacity = '0.8';
            meta.appendChild(title);
            meta.appendChild(sub);

            const actions = document.createElement('div');
            actions.style.display = 'flex';
            actions.style.gap = '8px';
            const dl = document.createElement('a');
            dl.textContent = 'Download';
            dl.href = it.data || it.url || '#';
            dl.download = it.name || 'download.png';
            dl.style.color = '#fff';
            dl.style.background = '#1a73e8';
            dl.style.padding = '8px 10px';
            dl.style.borderRadius = '6px';
            dl.style.textDecoration = 'none';
            actions.appendChild(dl);

            row.appendChild(thumb);
            row.appendChild(meta);
            row.appendChild(actions);
            container.appendChild(row);
        });
    } catch (e) {
        console.warn('renderDownloads failed', e);
    }
}

// Global message receiver: record camera captures posted by camera iframe
window.addEventListener('message', (ev) => {
    try {
        if (!ev.data) return;
        // existing closeAppStub handler is elsewhere; here we capture camera images
        if (ev.data.type === 'cameraCapture' && ev.data.data) {
            // store in localStorage list
            try {
                const raw = localStorage.getItem('sim_downloads_list');
                const list = raw ? JSON.parse(raw) : [];
                list.push({
                    id: 'dl_' + (Date.now()),
                    name: 'Camera_' + (new Date()).toISOString().replace(/[:.]/g, '-').slice(0,19) + '.png',
                    data: ev.data.data,
                    date: Date.now()
                });
                localStorage.setItem('sim_downloads_list', JSON.stringify(list));
            } catch (e) {
                console.warn('Failed to persist camera capture', e);
            }
            // If downloads view is open, refresh it
            try { if (currentView === 'downloads') renderDownloads(); } catch (e) {}
        }
    } catch (e) {
        // ignore malformed messages
    }
});

/* KitKat / Literal mode toggle
   Calling window.toggleKitkatMode(true) will enable the mode;
   window.toggleKitkatMode(false) will disable it. */
window.toggleKitkatMode = function enableKitkatMode(on = true) {
    try {
        const root = document.documentElement;
        if (on) root.classList.add('kitkat-mode'); else root.classList.remove('kitkat-mode');

        // Swap app drawer opener icon (persistent in DOM even when hidden)
        const opener = document.getElementById('app-drawer-opener');
        if (opener && opener.querySelector('img')) {
            opener.querySelector('img').src = on ? '/android_appmenuiconkitkat.png' : '/android_appmenu_OPENER.png';
        }

        // Replace the google widget entirely with provided asset when enabling, restore basic structure when disabling
        const googleWidget = document.getElementById('google-widget');
        if (googleWidget) {
            if (on) {
                // Clear existing children and place the provided widget image
                googleWidget.innerHTML = '';
                const img = document.createElement('img');
                img.src = '/android_googlewidget.png';
                img.alt = 'Google widget (KitKat)';
                img.style.width = '100%';
                img.style.height = '100%';
                img.style.objectFit = 'cover';
                googleWidget.appendChild(img);
            } else {
                // restore original simple structure
                googleWidget.innerHTML = `<div class="google-left">Google</div><img class="google-right" src="/7094701-middle-removebg-preview.png" alt="Google icon">`;
            }
        }

        // Ensure any dynamically created app icons or other UI respond to the mode by forcing reflow
        requestAnimationFrame(() => { void document.body.offsetWidth; });
    } catch (e) {
        console.warn('toggleKitkatMode failed', e);
    }
};

// Hook global fatal handlers
window.addEventListener('error', function (ev) {
    console.error('Unhandled error:', ev.error || ev.message);
    try { showFatalOverlay(); } catch(e) {}
});
window.addEventListener('unhandledrejection', function (ev) {
    console.error('Unhandled rejection:', ev.reason);
    try { showFatalOverlay(); } catch(e) {}
});

