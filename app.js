import { 
    loadImage, 
    loadConfig, 
    computeCoverTransform, 
    drawCover, 
    drawCityscapeInWindow 
} from './utils.js';
import { 
    createMaskedBedroom, 
    createMaskedMonitor 
} from './processors.js';

const ASSETS = {
    bedroom: '/create-a-cozy-lofistyle-bedroom-interior.jpg',
    cityscape: '/create-a-lofistyle-cityscape-scene-in-so.jpg',
    monitor: '/old-school-computer-monitor-solid-black-.png'
};

const canvas = document.getElementById('main-canvas');
const ctx = canvas.getContext('2d');
const loader = document.getElementById('loader');

let bedroomImg = null;
let cityscapeImg = null;
let monitorImg = null;
let processedBedroom = null; // { canvas, windowBox }
let processedMonitor = null; // { canvas, windowBox }
let cityscapeConfig = {
    scale: 1.0,
    offsetX: 0.0,
    offsetY: 0.0
};
let monitorConfig = {
    x: 0.5,
    y: 0.65,
    scale: 0.25,
    zIndex: 10,
    flipHorizontal: false,
    blueScreen: {
        scaleX: 1.0,
        scaleY: 1.0,
        offsetX: 0.0,
        offsetY: 0.0,
        color: '#0044ff'
    }
};
let monitorState = {
    x: 0.5,
    y: 0.65,
    dragging: false,
    dragStart: { x: 0, y: 0 },
    basePos: { x: 0, y: 0 },
    rect: { x: 0, y: 0, w: 0, h: 0 }
};
// Temp canvas to render the blue screen with mask each frame
let screenTempCanvas = null;

const CONFIG_URL = '/cityscape-config.json';
const MONITOR_CONFIG_URL = '/monitor-config.json';

>>>>>>> REPLACE

<<<<<<< SEARCH
function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

function loadConfig(url) {
    return fetch(url)
        .then(res => {
            if (!res.ok) throw new Error('Failed to load config');
            return res.json();
        })
        .catch(err => {
            console.warn('Using default cityscape config due to error:', err);
            return null;
        });
}
=======

async function init() {
    try {
        // Resize canvas immediately to fit screen
        resize();
        window.addEventListener('resize', resize);
        setupInteraction();

        // Load images and config
        const [bedroom, cityscape, cityConf, monitor, monConf] = await Promise.all([
            loadImage(ASSETS.bedroom),
            loadImage(ASSETS.cityscape),
            loadConfig(CONFIG_URL),
            loadImage(ASSETS.monitor),
            loadConfig(MONITOR_CONFIG_URL)
        ]);

        bedroomImg = bedroom;
        cityscapeImg = cityscape;
        monitorImg = monitor;

        if (cityConf && typeof cityConf === 'object') {
            cityscapeConfig = {
                scale: typeof cityConf.scale === 'number' ? cityConf.scale : 1.0,
                offsetX: typeof cityConf.offsetX === 'number' ? cityConf.offsetX : 0.0,
                offsetY: typeof cityConf.offsetY === 'number' ? cityConf.offsetY : 0.0
            };
        }

        if (monConf && typeof monConf === 'object') {
            monitorConfig = {
                x: typeof monConf.x === 'number' ? monConf.x : 0.5,
                y: typeof monConf.y === 'number' ? monConf.y : 0.65,
                scale: typeof monConf.scale === 'number' ? monConf.scale : 0.25,
                zIndex: typeof monConf.zIndex === 'number' ? monConf.zIndex : 10,
                flipHorizontal: typeof monConf.flipHorizontal === 'boolean' ? monConf.flipHorizontal : false,
                blueScreen: {
                    scaleX: monConf.blueScreen && typeof monConf.blueScreen.scaleX === 'number'
                        ? monConf.blueScreen.scaleX
                        : 1.0,
                    scaleY: monConf.blueScreen && typeof monConf.blueScreen.scaleY === 'number'
                        ? monConf.blueScreen.scaleY
                        : 1.0,
                    offsetX: monConf.blueScreen && typeof monConf.blueScreen.offsetX === 'number'
                        ? monConf.blueScreen.offsetX
                        : 0.0,
                    offsetY: monConf.blueScreen && typeof monConf.blueScreen.offsetY === 'number'
                        ? monConf.blueScreen.offsetY
                        : 0.0,
                    color: typeof monConf.blueScreen === 'object' && typeof monConf.blueScreen.color === 'string'
                        ? monConf.blueScreen.color
                        : '#0044ff'
                }
            };
            // Initialize state position
            monitorState.x = monitorConfig.x;
            monitorState.y = monitorConfig.y;
        }

        // Process the bedroom image to create transparency in the window
        processedBedroom = createMaskedBedroom(bedroomImg);

        // Process the monitor image to create transparency in the screen region
        processedMonitor = createMaskedMonitor(monitorImg);

        // Hide loader
        loader.classList.add('hidden');

        // Start render loop
        requestAnimationFrame(render);

    } catch (e) {
        loader.textContent = "Error loading assets.";
        console.error(e);
    }
}

function setupInteraction() {
    // Mouse events
    canvas.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    
    // Touch events
    canvas.addEventListener('touchstart', (e) => handlePointerDown(e.touches[0]));
    window.addEventListener('touchmove', (e) => {
        // prevent scrolling
        if (monitorState.dragging) e.preventDefault(); 
        handlePointerMove(e.touches[0]);
    }, { passive: false });
    window.addEventListener('touchend', handlePointerUp);
}

function handlePointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Check collision with monitor rect
    if (x >= monitorState.rect.x && 
        x <= monitorState.rect.x + monitorState.rect.w &&
        y >= monitorState.rect.y && 
        y <= monitorState.rect.y + monitorState.rect.h) {
            
        monitorState.dragging = true;
        monitorState.dragStart = { x, y };
        monitorState.basePos = { x: monitorState.x, y: monitorState.y };
    }
}

function handlePointerMove(e) {
    if (!monitorState.dragging || !processedBedroom) return;

    const rect = canvas.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    const deltaX = currentX - monitorState.dragStart.x;
    const deltaY = currentY - monitorState.dragStart.y;

    // Get render dimensions to normalize movement
    const { canvas: bedroomCanvas } = processedBedroom;
    const transform = computeCoverTransform(
        bedroomCanvas.width,
        bedroomCanvas.height,
        canvas.width,
        canvas.height
    );

    // Convert pixel delta to normalized coordinate delta
    monitorState.x = monitorState.basePos.x + deltaX / transform.renderW;
    monitorState.y = monitorState.basePos.y + deltaY / transform.renderH;

    // Log normalized position so you can reuse it in JSON later
    console.log('Monitor position (normalized):', {
        x: monitorState.x,
        y: monitorState.y
    });

    // Update rect based on new position
    monitorState.rect.x = monitorState.x - monitorConfig.scale * monitorState.rect.w / 2;
    monitorState.rect.y = monitorState.y - monitorConfig.scale * monitorState.rect.h / 2;

    requestAnimationFrame(render);
}

function handlePointerUp() {
    if (!monitorState.dragging) return;

    monitorState.dragging = false;
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    // Trigger a re-render immediately after resize
    if (processedBedroom) requestAnimationFrame(render);
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

function loadConfig(url) {
    return fetch(url)
        .then(res => {
            if (!res.ok) throw new Error('Failed to load config');
            return res.json();
        })
        .catch(err => {
            console.warn('Using default cityscape config due to error:', err);
            return null;
        });
}

function createMaskedBedroom(img) {
    // Create an offscreen canvas to process the image data
    const offCanvas = document.createElement('canvas');
    offCanvas.width = img.width;
    offCanvas.height = img.height;
    const offCtx = offCanvas.getContext('2d');

    // Draw original image
    offCtx.drawImage(img, 0, 0);

    // Get pixel data
    const imageData = offCtx.getImageData(0, 0, offCanvas.width, offCanvas.height);
    const data = imageData.data;
    const width = offCanvas.width;
    const height = offCanvas.height;

    // Build a mask of "dark" pixels, constrained to the right side
    const darkMask = new Uint8Array(width * height);
    const minX = Math.floor(width * DETECTION_CONFIG.minXRatio);

    for (let y = 0; y < height; y++) {
        for (let x = minX; x < width; x++) {
            const index = (y * width + x) * 4;
            const r = data[index];
            const g = data[index + 1];
            const b = data[index + 2];

            const maxVal = Math.max(r, g, b);
            if (maxVal < DETECTION_CONFIG.darkThreshold) {
                darkMask[y * width + x] = 1;
            }
        }
    }

    // Connected-component search to find the largest contiguous dark region
    const visited = new Uint8Array(width * height);
    const selectedMask = new Uint8Array(width * height);
    let bestSize = 0;
    let bestBox = null; // {minX, minY, maxX, maxY}

    // Updated to 8-way connectivity to properly detect diagonal lines and regions
    // This prevents diagonal features from being split into separate components
    const neighbors = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1]
    ];

    for (let y = 0; y < height; y++) {
        for (let x = minX; x < width; x++) {
            const idx = y * width + x;
            if (!darkMask[idx] || visited[idx]) continue;

            // Flood fill from this seed
            const stack = [idx];
            const componentPixels = [];
            visited[idx] = 1;

            while (stack.length) {
                const current = stack.pop();
                componentPixels.push(current);

                const cx = current % width;
                const cy = (current / width) | 0;

                for (let i = 0; i < neighbors.length; i++) {
                    const nx = cx + neighbors[i][0];
                    const ny = cy + neighbors[i][1];
                    if (nx < minX || nx >= width || ny < 0 || ny >= height) continue;

                    const nIdx = ny * width + nx;
                    if (!darkMask[nIdx] || visited[nIdx]) continue;

                    visited[nIdx] = 1;
                    stack.push(nIdx);
                }
            }

            // Keep only the largest contiguous dark region
            if (componentPixels.length > bestSize) {
                bestSize = componentPixels.length;
                selectedMask.fill(0);

                let compMinX = width, compMaxX = 0;
                let compMinY = height, compMaxY = 0;

                for (let i = 0; i < componentPixels.length; i++) {
                    const p = componentPixels[i];
                    selectedMask[p] = 1;

                    const px = p % width;
                    const py = (p / width) | 0;
                    if (px < compMinX) compMinX = px;
                    if (px > compMaxX) compMaxX = px;
                    if (py < compMinY) compMinY = py;
                    if (py > compMaxY) compMaxY = py;
                }

                bestBox = {
                    minX: compMinX,
                    minY: compMinY,
                    maxX: compMaxX,
                    maxY: compMaxY
                };
            }
        }
    }

    // Apply transparency only to the selected largest region
    if (bestSize > 0) {
        // 1. Fill islands: Capture any unconnected dark pixels within the main window bounding box
        for (let y = bestBox.minY; y <= bestBox.maxY; y++) {
            for (let x = bestBox.minX; x <= bestBox.maxX; x++) {
                const idx = y * width + x;
                if (darkMask[idx]) {
                    selectedMask[idx] = 1;
                }
            }
        }

        // 2. Dilate: Expand the mask by 1 pixel to clean up anti-aliased edges and leftovers
        const dilatedMask = new Uint8Array(selectedMask.length);
        dilatedMask.set(selectedMask);

        for (let i = 0; i < width * height; i++) {
            if (selectedMask[i]) {
                const cx = i % width;
                const cy = (i / width) | 0;

                // Expand to 4 neighbors
                if (cx + 1 < width) dilatedMask[i + 1] = 1;
                if (cx - 1 >= 0) dilatedMask[i - 1] = 1;
                if (cy + 1 < height) dilatedMask[i + width] = 1;
                if (cy - 1 >= 0) dilatedMask[i - width] = 1;
            }
        }

        for (let i = 0; i < dilatedMask.length; i++) {
            if (!dilatedMask[i]) continue;
            const index = i * 4;
            data[index + 3] = 0;
        }
    }

    // Put modified data back
    offCtx.putImageData(imageData, 0, 0);

    // Compute normalized window box (relative to image size)
    let windowBox = null;
    if (bestBox) {
        const boxWidth = bestBox.maxX - bestBox.minX + 1;
        const boxHeight = bestBox.maxY - bestBox.minY + 1;
        windowBox = {
            x: bestBox.minX / width,
            y: bestBox.minY / height,
            w: boxWidth / width,
            h: boxHeight / height
        };
    }

    return {
        canvas: offCanvas,
        windowBox
    };
}

/**
 * Create a version of the monitor image where the main dark screen region
 * is made transparent. Also returns a normalized bounding box of that region.
 */
function createMaskedMonitor(img) {
    const offCanvas = document.createElement('canvas');
    offCanvas.width = img.width;
    offCanvas.height = img.height;
    const offCtx = offCanvas.getContext('2d');

    offCtx.drawImage(img, 0, 0);

    const imageData = offCtx.getImageData(0, 0, offCanvas.width, offCanvas.height);
    const data = imageData.data;
    const width = offCanvas.width;
    const height = offCanvas.height;

    // Slightly stricter threshold since the monitor screen is very dark
    const darkThreshold = 40;

    const darkMask = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const index = (y * width + x) * 4;
            const r = data[index];
            const g = data[index + 1];
            const b = data[index + 2];
            const a = data[index + 3]; // original alpha

            // Only consider pixels that were originally opaque (or semi-opaque)
            // so already-transparent regions never contribute to the blue-screen mask.
            if (a === 0) continue;

            const maxVal = Math.max(r, g, b);
            if (maxVal < darkThreshold) {
                darkMask[y * width + x] = 1;
            }
        }
    }

    // Connected-component search to find the largest dark region (the screen)
    const visited = new Uint8Array(width * height);
    const selectedMask = new Uint8Array(width * height);
    let bestSize = 0;
    let bestBox = null;

    const neighbors = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1]
    ];

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = y * width + x;
            if (!darkMask[idx] || visited[idx]) continue;

            const stack = [idx];
            const componentPixels = [];
            visited[idx] = 1;

            while (stack.length) {
                const current = stack.pop();
                componentPixels.push(current);

                const cx = current % width;
                const cy = (current / width) | 0;

                for (let i = 0; i < neighbors.length; i++) {
                    const nx = cx + neighbors[i][0];
                    const ny = cy + neighbors[i][1];
                    if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;

                    const nIdx = ny * width + nx;
                    if (!darkMask[nIdx] || visited[nIdx]) continue;

                    visited[nIdx] = 1;
                    stack.push(nIdx);
                }
            }

            if (componentPixels.length > bestSize) {
                bestSize = componentPixels.length;
                selectedMask.fill(0);

                let compMinX = width, compMaxX = 0;
                let compMinY = height, compMaxY = 0;

                for (let i = 0; i < componentPixels.length; i++) {
                    const p = componentPixels[i];
                    selectedMask[p] = 1;

                    const px = p % width;
                    const py = (p / width) | 0;
                    if (px < compMinX) compMinX = px;
                    if (px > compMaxX) compMaxX = px;
                    if (py < compMinY) compMinY = py;
                    if (py > compMaxY) compMaxY = py;
                }

                bestBox = {
                    minX: compMinX,
                    minY: compMinY,
                    maxX: compMaxX,
                    maxY: compMaxY
                };
            }
        }
    }

    let screenMaskCanvas = null;

    if (bestSize > 0 && bestBox) {
        // Fill any dark islands within the bounding box
        for (let y = bestBox.minY; y <= bestBox.maxY; y++) {
            for (let x = bestBox.minX; x <= bestBox.maxX; x++) {
                const idx = y * width + x;
                if (darkMask[idx]) {
                    selectedMask[idx] = 1;
                }
            }
        }

        // Slight dilation to clear anti-aliased edges
        const dilatedMask = new Uint8Array(selectedMask.length);
        dilatedMask.set(selectedMask);

        for (let i = 0; i < width * height; i++) {
            if (!selectedMask[i]) continue;
            const cx = i % width;
            const cy = (i / width) | 0;

            if (cx + 1 < width) dilatedMask[i + 1] = 1;
            if (cx - 1 >= 0) dilatedMask[i - 1] = 1;
            if (cy + 1 < height) dilatedMask[i + width] = 1;
            if (cy - 1 >= 0) dilatedMask[i - width] = 1;
        }

        // Build a mask canvas to later clip the blue screen exactly to the dark region
        screenMaskCanvas = document.createElement('canvas');
        screenMaskCanvas.width = width;
        screenMaskCanvas.height = height;
        const maskCtx = screenMaskCanvas.getContext('2d');
        const maskImageData = maskCtx.createImageData(width, height);
        const maskData = maskImageData.data;

        for (let i = 0; i < dilatedMask.length; i++) {
            const on = dilatedMask[i];
            const idx4 = i * 4;
            if (on) {
                maskData[idx4] = 255;
                maskData[idx4 + 1] = 255;
                maskData[idx4 + 2] = 255;
                maskData[idx4 + 3] = 255;
            } else {
                maskData[idx4] = 0;
                maskData[idx4 + 1] = 0;
                maskData[idx4 + 2] = 0;
                maskData[idx4 + 3] = 0;
            }
        }
        maskCtx.putImageData(maskImageData, 0, 0);

        // Finally, make the detected screen area transparent in the monitor image
        for (let i = 0; i < dilatedMask.length; i++) {
            if (!dilatedMask[i]) continue;
            const index = i * 4;
            data[index + 3] = 0;
        }
    }

    offCtx.putImageData(imageData, 0, 0);

    let windowBox = null;
    if (bestBox) {
        const boxWidth = bestBox.maxX - bestBox.minX + 1;
        const boxHeight = bestBox.maxY - bestBox.minY + 1;
        windowBox = {
            x: bestBox.minX / width,
            y: bestBox.minY / height,
            w: boxWidth / width,
            h: boxHeight / height
        };
    }

    return {
        canvas: offCanvas,
        windowBox,
        screenMaskCanvas
    };
}

/**
 * Compute parameters for object-fit: cover without drawing.
 */
function computeCoverTransform(imgWidth, imgHeight, canvasWidth, canvasHeight) {
    const imgRatio = imgWidth / imgHeight;
    const canvasRatio = canvasWidth / canvasHeight;

    let renderW, renderH, offsetX, offsetY;

    if (canvasRatio > imgRatio) {
        renderW = canvasWidth;
        renderH = canvasWidth / imgRatio;
        offsetX = 0;
        offsetY = (canvasHeight - renderH) / 2;
    } else {
        renderW = canvasHeight * imgRatio;
        renderH = canvasHeight;
        offsetX = (canvasWidth - renderW) / 2;
        offsetY = 0;
    }

    return { offsetX, offsetY, renderW, renderH };
}

/**
 * Helper to simulate object-fit: cover on canvas
 */
function drawCover(ctx, img, canvasWidth, canvasHeight) {
    const { offsetX, offsetY, renderW, renderH } = computeCoverTransform(
        img.width,
        img.height,
        canvasWidth,
        canvasHeight
    );

    ctx.drawImage(img, offsetX, offsetY, renderW, renderH);
    return { offsetX, offsetY, renderW, renderH };
}

/**
 * Draw an image fully visible, contained within a destination rectangle.
 */
function drawContainIntoRect(ctx, img, dstX, dstY, dstW, dstH) {
    const imgRatio = img.width / img.height;
    const rectRatio = dstW / dstH;

    let renderW, renderH, offsetX, offsetY;

    if (rectRatio > imgRatio) {
        // limited by height
        renderH = dstH;
        renderW = dstH * imgRatio;
        offsetX = dstX + (dstW - renderW) / 2;
        offsetY = dstY;
    } else {
        // limited by width
        renderW = dstW;
        renderH = dstW / imgRatio;
        offsetX = dstX;
        offsetY = dstY + (dstH - renderH) / 2;
    }

    ctx.drawImage(img, offsetX, offsetY, renderW, renderH);
}

function drawCityscapeInWindow(ctx, img, dstX, dstY, dstW, dstH, config) {
    const imgRatio = img.width / img.height;
    const rectRatio = dstW / dstH;

    let baseW, baseH;

    if (rectRatio > imgRatio) {
        // limited by height
        baseH = dstH;
        baseW = dstH * imgRatio;
    } else {
        // limited by width
        baseW = dstW;
        baseH = dstW / imgRatio;
    }

    const scale = typeof config.scale === 'number' ? config.scale : 1.0;
    const renderW = baseW * scale;
    const renderH = baseH * scale;

    // Start centered
    let offsetX = dstX + (dstW - renderW) / 2;
    let offsetY = dstY + (dstH - renderH) / 2;

    // offsetX / offsetY are in [-1, 1], where 1 shifts by the max free space
    const cfgOffsetX = typeof config.offsetX === 'number' ? config.offsetX : 0.0;
    const cfgOffsetY = typeof config.offsetY === 'number' ? config.offsetY : 0.0;

    const freeX = dstW - renderW;
    const freeY = dstH - renderH;

    offsetX += (freeX / 2) * cfgOffsetX;
    offsetY += (freeY / 2) * cfgOffsetY;

    ctx.drawImage(img, offsetX, offsetY, renderW, renderH);
}

function render() {
    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Solid background
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!processedBedroom || !processedBedroom.windowBox || !cityscapeImg) {
        // Fallback: just draw bedroom if available
        if (processedBedroom && processedBedroom.canvas) {
            drawCover(ctx, processedBedroom.canvas, canvas.width, canvas.height);
        }
        return;
    }

    const { canvas: bedroomCanvas, windowBox } = processedBedroom;

    // Compute how the bedroom is scaled on the canvas
    const transform = computeCoverTransform(
        bedroomCanvas.width,
        bedroomCanvas.height,
        canvas.width,
        canvas.height
    );

    // Map normalized window box to canvas coordinates
    const windowCanvasX = transform.offsetX + windowBox.x * transform.renderW;
    const windowCanvasY = transform.offsetY + windowBox.y * transform.renderH;
    const windowCanvasW = windowBox.w * transform.renderW;
    const windowCanvasH = windowBox.h * transform.renderH;

    // Draw cityscape using JSON-controlled settings within the detected window region
    drawCityscapeInWindow(
        ctx,
        cityscapeImg,
        windowCanvasX,
        windowCanvasY,
        windowCanvasW,
        windowCanvasH,
        cityscapeConfig
    );

    // Draw bedroom over the top (with transparent window hole)
    drawCover(ctx, bedroomCanvas, canvas.width, canvas.height);

    // Draw monitor on top if loaded
    if (monitorImg) {
        drawMonitor(ctx, transform);
    }
}

init();

/**
 * Draw the monitor (processed with a transparent screen) and update its hitbox.
 * A solid blue "error" screen is rendered behind the transparent region.
 */
function drawMonitor(ctx, transform) {
    const sourceImg = processedMonitor && processedMonitor.canvas ? processedMonitor.canvas : monitorImg;
    const screenMaskCanvas = processedMonitor ? processedMonitor.screenMaskCanvas : null;
    const screenBox = processedMonitor ? processedMonitor.windowBox : null;

    const scale = typeof monitorConfig.scale === 'number' ? monitorConfig.scale : 0.25;

    // Blue screen render settings from JSON
    const blueScreenCfg = monitorConfig.blueScreen || {};
    const blueScaleX = typeof blueScreenCfg.scaleX === 'number' ? blueScreenCfg.scaleX : 1.0;
    const blueScaleY = typeof blueScreenCfg.scaleY === 'number' ? blueScreenCfg.scaleY : 1.0;
    const blueOffsetX = typeof blueScreenCfg.offsetX === 'number' ? blueScreenCfg.offsetX : 0.0; // [-1, 1]
    const blueOffsetY = typeof blueScreenCfg.offsetY === 'number' ? blueScreenCfg.offsetY : 0.0; // [-1, 1]
    const blueColor = typeof blueScreenCfg.color === 'string' ? blueScreenCfg.color : '#0044ff';

    // Center position in canvas space (monitorState.x/y are normalized to bedroom render)
    const centerX = transform.offsetX + monitorState.x * transform.renderW;
    const centerY = transform.offsetY + monitorState.y * transform.renderH;

    // Size proportional to bedroom render height, preserve aspect ratio
    const baseH = transform.renderH * scale;
    const aspect = sourceImg.width / sourceImg.height;
    const baseW = baseH * aspect;

    const x = centerX - baseW / 2;
    const y = centerY - baseH / 2;

    // Update hitbox for dragging
    monitorState.rect.x = x;
    monitorState.rect.y = y;
    monitorState.rect.w = baseW;
    monitorState.rect.h = baseH;

    // Draw blue error screen using the precise mask of the dark region
    if (screenMaskCanvas) {
        if (!screenTempCanvas) {
            screenTempCanvas = document.createElement('canvas');
        }
        screenTempCanvas.width = baseW;
        screenTempCanvas.height = baseH;
        const tempCtx = screenTempCanvas.getContext('2d');

        // Fill blue region inside the monitor area, with scale/offset from JSON
        tempCtx.clearRect(0, 0, baseW, baseH);
        tempCtx.fillStyle = blueColor;

        // Clamp blue scale to [0, 1] per axis so it stays inside the monitor area
        const clampedBlueScaleX = Math.max(0, Math.min(1, blueScaleX));
        const clampedBlueScaleY = Math.max(0, Math.min(1, blueScaleY));
        const blueW = baseW * clampedBlueScaleX;
        const blueH = baseH * clampedBlueScaleY;

        const freeX = baseW - blueW;
        const freeY = baseH - blueH;

        // Offsets are in [-1, 1], where 0 is centered
        const blueX = (baseW - blueW) / 2 + (freeX / 2) * blueOffsetX;
        const blueY = (baseH - blueH) / 2 + (freeY / 2) * blueOffsetY;

        tempCtx.fillRect(blueX, blueY, blueW, blueH);

        // Clip blue to the detected screen shape
        tempCtx.globalCompositeOperation = 'destination-in';
        tempCtx.drawImage(screenMaskCanvas, 0, 0, baseW, baseH);
        tempCtx.globalCompositeOperation = 'source-over';

        if (monitorConfig.flipHorizontal) {
            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.scale(-1, 1);
            ctx.drawImage(screenTempCanvas, -baseW / 2, -baseH / 2, baseW, baseH);
            ctx.drawImage(sourceImg, -baseW / 2, -baseH / 2, baseW, baseH);
            ctx.restore();
        } else {
            ctx.drawImage(screenTempCanvas, x, y, baseW, baseH);
            ctx.drawImage(sourceImg, x, y, baseW, baseH);
        }
    } else {
        // Fallback: no mask, just draw monitor
        if (monitorConfig.flipHorizontal) {
            ctx.save();
            ctx.translate(centerX, centerY);
            ctx.scale(-1, 1);
            ctx.drawImage(sourceImg, -baseW / 2, -baseH / 2, baseW, baseH);
            ctx.restore();
        } else {
            ctx.drawImage(sourceImg, x, y, baseW, baseH);
        }
    }
}