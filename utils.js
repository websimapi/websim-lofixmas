/**
 * Compute parameters for object-fit: cover without drawing.
 */
export function computeCoverTransform(imgWidth, imgHeight, canvasWidth, canvasHeight) {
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
export function drawCover(ctx, img, canvasWidth, canvasHeight) {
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
export function drawContainIntoRect(ctx, img, dstX, dstY, dstW, dstH) {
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

export function drawCityscapeInWindow(ctx, img, dstX, dstY, dstW, dstH, config) {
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

export function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

export function loadConfig(url) {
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