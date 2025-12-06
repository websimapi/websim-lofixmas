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

    // Scan for black region
    // Based on prompt: "large black region... dominates the wall on the right"

    // We will use a flood fill or connected components if simple thresholding is messy,
    // but for high contrast lofi art, thresholding with spatial constraints is usually robust.

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const index = (y * width + x) * 4;
            const r = data[index];
            const g = data[index + 1];
            const b = data[index + 2];

            // Calculate luminance or max channel brightness
            const maxVal = Math.max(r, g, b);

            // Check if pixel is within our spatial constraint (right side) and is dark
            if (x > width * DETECTION_CONFIG.minXRatio && maxVal < DETECTION_CONFIG.darkThreshold) {
                // Turn alpha to 0 (transparent)
                data[index + 3] = 0;
            }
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

function render() {
    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw Cityscape (Background)
    // We want the cityscape to feel like it's "outside". 
    // We draw it covering the screen.
    if (cityscapeImg) {
        drawCover(ctx, cityscapeImg, canvas.width, canvas.height);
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