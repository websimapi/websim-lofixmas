const ASSETS = {
    bedroom: '/create-a-cozy-lofistyle-bedroom-interior.jpg',
    cityscape: '/create-a-lofistyle-cityscape-scene-in-so.jpg'
};

const canvas = document.getElementById('main-canvas');
const ctx = canvas.getContext('2d');
const loader = document.getElementById('loader');

let bedroomImg = null;
let cityscapeImg = null;
let processedBedroom = null; // { canvas, windowBox }
let cityscapeConfig = {
    scale: 1.0,
    offsetX: 0.0,
    offsetY: 0.0
};

// Configuration for window detection (now overridable from JSON)
let DETECTION_CONFIG = {
    // RGB threshold below which a pixel is considered "black"
    darkThreshold: 35, 
    // Heuristic: The description places the window on the right. 
    // We ignore dark pixels on the far left to preserve shadows/black objects there.
    minXRatio: 0.3,
    // How many times to expand the main dark region to catch stray pixels nearby
    dilationIterations: 3
};

const CONFIG_URL = '/cityscape-config.json';

// Configuration for window detection
const DETECTION_CONFIG = {
    // RGB threshold below which a pixel is considered "black"
    darkThreshold: 35, 
    // Heuristic: The description places the window on the right. 
    // We ignore dark pixels on the far left to preserve shadows/black objects there.
    minXRatio: 0.3 
};

async function init() {
    try {
        // Resize canvas immediately to fit screen
        resize();
        window.addEventListener('resize', resize);

        // Load images and config
        const [bedroom, cityscape, config] = await Promise.all([
            loadImage(ASSETS.bedroom),
            loadImage(ASSETS.cityscape),
            loadConfig(CONFIG_URL)
        ]);

        bedroomImg = bedroom;
        cityscapeImg = cityscape;
        if (config && typeof config === 'object') {
            cityscapeConfig = {
                scale: typeof config.scale === 'number' ? config.scale : 1.0,
                offsetX: typeof config.offsetX === 'number' ? config.offsetX : 0.0,
                offsetY: typeof config.offsetY === 'number' ? config.offsetY : 0.0
            };

            // Optionally override detection settings from JSON
            DETECTION_CONFIG = {
                darkThreshold: typeof config.detectionDarkThreshold === 'number'
                    ? config.detectionDarkThreshold
                    : DETECTION_CONFIG.darkThreshold,
                minXRatio: typeof config.detectionMinXRatio === 'number'
                    ? config.detectionMinXRatio
                    : DETECTION_CONFIG.minXRatio,
                dilationIterations: typeof config.detectionDilationIterations === 'number'
                    ? config.detectionDilationIterations
                    : DETECTION_CONFIG.dilationIterations
            };
        }

        // Process the bedroom image to create transparency in the window
        processedBedroom = createMaskedBedroom(bedroomImg);

        // Hide loader
        loader.classList.add('hidden');

        // Start render loop
        requestAnimationFrame(render);

    } catch (e) {
        loader.textContent = "Error loading assets.";
        console.error(e);
    }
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
    const darkThreshold = DETECTION_CONFIG.darkThreshold;

    for (let y = 0; y < height; y++) {
        for (let x = minX; x < width; x++) {
            const index = (y * width + x) * 4;
            const r = data[index];
            const g = data[index + 1];
            const b = data[index + 2];

            const maxVal = Math.max(r, g, b);
            if (maxVal < darkThreshold) {
                darkMask[y * width + x] = 1;
            }
        }
    }

    // Connected-component search to find the largest contiguous dark region
    const visited = new Uint8Array(width * height);
    const selectedMask = new Uint8Array(width * height);
    let bestSize = 0;
    let bestBox = null; // {minX, minY, maxX, maxY}

    const neighbors = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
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

    // Expand the selected region slightly to include stray dark pixels near the window
    if (bestSize > 0) {
        const dilationNeighbors = [
            [1, 0], [-1, 0],
            [0, 1], [0, -1],
            [1, 1], [1, -1],
            [-1, 1], [-1, -1]
        ];

        const iterations = Math.max(1, DETECTION_CONFIG.dilationIterations | 0);
        const len = selectedMask.length;
        const expandedMask = new Uint8Array(len);

        for (let iter = 0; iter < iterations; iter++) {
            expandedMask.fill(0);

            for (let y = 0; y < height; y++) {
                for (let x = minX; x < width; x++) {
                    const idx = y * width + x;
                    if (!darkMask[idx]) continue;

                    if (selectedMask[idx]) {
                        expandedMask[idx] = 1;
                        continue;
                    }

                    // If this dark pixel touches the main selected region, include it
                    for (let k = 0; k < dilationNeighbors.length; k++) {
                        const nx = x + dilationNeighbors[k][0];
                        const ny = y + dilationNeighbors[k][1];
                        if (nx < minX || nx >= width || ny < 0 || ny >= height) continue;
                        const nIdx = ny * width + nx;
                        if (selectedMask[nIdx]) {
                            expandedMask[idx] = 1;
                            break;
                        }
                    }
                }
            }

            // Merge expansion into selectedMask for the next iteration
            for (let i = 0; i < len; i++) {
                if (expandedMask[i]) selectedMask[i] = 1;
            }
        }

        // Apply transparency to the expanded selected region
        for (let i = 0; i < len; i++) {
            if (!selectedMask[i]) continue;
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
}

init();