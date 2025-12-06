const ASSETS = {
    bedroom: '/create-a-cozy-lofistyle-bedroom-interior.jpg',
    cityscape: '/create-a-lofistyle-cityscape-viewed-thro.jpg'
};

const canvas = document.getElementById('main-canvas');
const ctx = canvas.getContext('2d');
const loader = document.getElementById('loader');

let bedroomImg = null;
let cityscapeImg = null;
let processedBedroomCanvas = null;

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

        // Load images
        [bedroomImg, cityscapeImg] = await Promise.all([
            loadImage(ASSETS.bedroom),
            loadImage(ASSETS.cityscape)
        ]);

        // Process the bedroom image to create transparency in the window
        processedBedroomCanvas = createMaskedBedroom(bedroomImg);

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
    if (processedBedroomCanvas) requestAnimationFrame(render);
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
                for (let i = 0; i < componentPixels.length; i++) {
                    selectedMask[componentPixels[i]] = 1;
                }
            }
        }
    }

    // Apply transparency only to the selected largest region
    if (bestSize > 0) {
        for (let i = 0; i < selectedMask.length; i++) {
            if (!selectedMask[i]) continue;
            const index = i * 4;
            data[index + 3] = 0;
        }
    }

    // Put modified data back
    offCtx.putImageData(imageData, 0, 0);
    return offCanvas;
}

/**
 * Helper to simulate object-fit: cover on canvas
 */
function drawCover(ctx, img, canvasWidth, canvasHeight) {
    const imgRatio = img.width / img.height;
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

    ctx.drawImage(img, offsetX, offsetY, renderW, renderH);
}

function drawCityscape(ctx, img, canvasWidth, canvasHeight) {
    const imgRatio = img.width / img.height;
    const canvasRatio = canvasWidth / canvasHeight;

    let renderW, renderH;

    // Calculate dimensions as if we were covering the screen
    if (canvasRatio > imgRatio) {
        renderW = canvasWidth;
        renderH = canvasWidth / imgRatio;
    } else {
        renderW = canvasHeight * imgRatio;
        renderH = canvasHeight;
    }

    // Zoom out (scale down) to show more content
    const zoomFactor = 0.7;
    renderW *= zoomFactor;
    renderH *= zoomFactor;

    // Align to the right side (where the window is) and center vertically
    // This ensures the image covers the window region despite being smaller
    const offsetX = canvasWidth - renderW;
    const offsetY = (canvasHeight - renderH) / 2;

    ctx.drawImage(img, offsetX, offsetY, renderW, renderH);
}

function render() {
    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw Cityscape (Background)
    // We want the cityscape to feel like it's "outside". 
    // Use custom draw to zoom out and fit more content in the window region
    if (cityscapeImg) {
        drawCityscape(ctx, cityscapeImg, canvas.width, canvas.height);
    }

    // 2. Draw Bedroom (Foreground with hole)
    // This sits on top.
    if (processedBedroomCanvas) {
        drawCover(ctx, processedBedroomCanvas, canvas.width, canvas.height);
    }

    // Optional: could add a requestAnimationFrame here for animation effects (rain, flickering lights)
    // For now, we just render on resize or init.
}

init();