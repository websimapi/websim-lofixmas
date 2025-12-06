import { computeCoverTransform, drawCover, drawCityscapeInWindow } from './utils.js';
import { drawMonitor } from './monitor.js';

export function renderScene(
    ctx,
    canvas,
    processedBedroom,
    cityscapeImg,
    cityscapeConfig,
    monitorImg,
    processedMonitor,
    monitorConfig,
    monitorState,
    logoImg,
    timestamp
) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!processedBedroom || !processedBedroom.windowBox || !cityscapeImg) {
        if (processedBedroom && processedBedroom.canvas) {
            drawCover(ctx, processedBedroom.canvas, canvas.width, canvas.height);
        }
        return;
    }

    const { canvas: bedroomCanvas, windowBox } = processedBedroom;

    const transform = computeCoverTransform(
        bedroomCanvas.width,
        bedroomCanvas.height,
        canvas.width,
        canvas.height
    );

    const windowCanvasX = transform.offsetX + windowBox.x * transform.renderW;
    const windowCanvasY = transform.offsetY + windowBox.y * transform.renderH;
    const windowCanvasW = windowBox.w * transform.renderW;
    const windowCanvasH = windowBox.h * transform.renderH;

    drawCityscapeInWindow(
        ctx,
        cityscapeImg,
        windowCanvasX,
        windowCanvasY,
        windowCanvasW,
        windowCanvasH,
        cityscapeConfig
    );

    drawCover(ctx, bedroomCanvas, canvas.width, canvas.height);

    if (monitorImg) {
        drawMonitor(ctx, transform, monitorImg, processedMonitor, monitorConfig, monitorState, logoImg, timestamp);
    }
}

