import { computeCoverTransform } from './utils.js';

export function setupInteraction(canvas, monitorState, getProcessedBedroom, monitorConfig, requestRender) {
    canvas.addEventListener('mousedown', e => handlePointerDown(e, canvas, monitorState));
    window.addEventListener('mousemove', e => handlePointerMove(e, canvas, monitorState, getProcessedBedroom, monitorConfig, requestRender));
    window.addEventListener('mouseup', () => handlePointerUp(monitorState));

    canvas.addEventListener('touchstart', e => {
        if (e.touches[0]) {
            handlePointerDown(e.touches[0], canvas, monitorState);
        }
    });
    window.addEventListener(
        'touchmove',
        e => {
            if (monitorState.dragging) e.preventDefault();
            if (e.touches[0]) {
                handlePointerMove(e.touches[0], canvas, monitorState, getProcessedBedroom, monitorConfig, requestRender);
            }
        },
        { passive: false }
    );
    window.addEventListener('touchend', () => handlePointerUp(monitorState));
}

function handlePointerDown(e, canvas, monitorState) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (
        x >= monitorState.rect.x &&
        x <= monitorState.rect.x + monitorState.rect.w &&
        y >= monitorState.rect.y &&
        y <= monitorState.rect.y + monitorState.rect.h
    ) {
        monitorState.dragging = true;
        monitorState.dragStart = { x, y };
        monitorState.basePos = { x: monitorState.x, y: monitorState.y };
    }
}

function handlePointerMove(e, canvas, monitorState, getProcessedBedroom, monitorConfig, requestRender) {
    if (!monitorState.dragging) return;

    const processedBedroom = getProcessedBedroom();
    if (!processedBedroom) return;

    const rect = canvas.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    const deltaX = currentX - monitorState.dragStart.x;
    const deltaY = currentY - monitorState.dragStart.y;

    const { canvas: bedroomCanvas } = processedBedroom;
    const transform = computeCoverTransform(
        bedroomCanvas.width,
        bedroomCanvas.height,
        canvas.width,
        canvas.height
    );

    monitorState.x = monitorState.basePos.x + deltaX / transform.renderW;
    monitorState.y = monitorState.basePos.y + deltaY / transform.renderH;

    console.log('Monitor position (normalized):', {
        x: monitorState.x,
        y: monitorState.y
    });

    monitorState.rect.x = monitorState.x - monitorConfig.scale * monitorState.rect.w / 2;
    monitorState.rect.y = monitorState.y - monitorConfig.scale * monitorState.rect.h / 2;

    requestRender();
}

function handlePointerUp(monitorState) {
    if (!monitorState.dragging) return;
    monitorState.dragging = false;
}