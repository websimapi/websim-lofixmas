import { computeCoverTransform } from './utils.js';

export function setupInteraction(canvas, monitorState, bearState, getProcessedBedroom, monitorConfig, bearConfig, requestRender) {
    canvas.addEventListener('mousedown', e => handlePointerDown(e, canvas, monitorState, bearState));
    window.addEventListener('mousemove', e => handlePointerMove(e, canvas, monitorState, bearState, getProcessedBedroom, monitorConfig, bearConfig, requestRender));
    window.addEventListener('mouseup', () => handlePointerUp(monitorState, bearState));

    canvas.addEventListener('touchstart', e => {
        if (e.touches[0]) {
            handlePointerDown(e.touches[0], canvas, monitorState, bearState);
        }
    });
    window.addEventListener(
        'touchmove',
        e => {
            if (monitorState.dragging || bearState.dragging) e.preventDefault();
            if (e.touches[0]) {
                handlePointerMove(e.touches[0], canvas, monitorState, bearState, getProcessedBedroom, monitorConfig, bearConfig, requestRender);
            }
        },
        { passive: false }
    );
    window.addEventListener('touchend', () => handlePointerUp(monitorState, bearState));
}

function handlePointerDown(e, canvas, monitorState, bearState) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Prefer bear hit if overlapping, so you can grab the bear even over the monitor
    if (
        x >= bearState.rect.x &&
        x <= bearState.rect.x + bearState.rect.w &&
        y >= bearState.rect.y &&
        y <= bearState.rect.y + bearState.rect.h
    ) {
        bearState.dragging = true;
        bearState.dragStart = { x, y };
        bearState.basePos = { x: bearConfigSafeX(bearState), y: bearConfigSafeY(bearState) };
        return;
    }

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

// Helpers to fall back if basePos not yet set
function bearConfigSafeX(bearState) {
    return typeof bearState.basePos?.x === 'number' ? bearState.basePos.x : 0.5;
}

function bearConfigSafeY(bearState) {
    return typeof bearState.basePos?.y === 'number' ? bearState.basePos.y : 0.5;
}

function handlePointerMove(e, canvas, monitorState, bearState, getProcessedBedroom, monitorConfig, bearConfig, requestRender) {
    if (!monitorState.dragging && !bearState.dragging) return;

    const processedBedroom = getProcessedBedroom();
    if (!processedBedroom) return;

    const rect = canvas.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;

    const { canvas: bedroomCanvas } = processedBedroom;
    const transform = computeCoverTransform(
        bedroomCanvas.width,
        bedroomCanvas.height,
        canvas.width,
        canvas.height
    );

    const deltaX = currentX - (monitorState.dragging ? monitorState.dragStart.x : bearState.dragStart.x);
    const deltaY = currentY - (monitorState.dragging ? monitorState.dragStart.y : bearState.dragStart.y);

    if (monitorState.dragging) {
        monitorState.x = monitorState.basePos.x + deltaX / transform.renderW;
        monitorState.y = monitorState.basePos.y + deltaY / transform.renderH;

        console.log('Monitor position (normalized):', {
            x: monitorState.x,
            y: monitorState.y
        });

        monitorState.rect.x = monitorState.x - monitorConfig.scale * monitorState.rect.w / 2;
        monitorState.rect.y = monitorState.y - monitorConfig.scale * monitorState.rect.h / 2;
    } else if (bearState.dragging) {
        // Update bear config normalized position
        bearConfig.x = bearConfig.x + deltaX / transform.renderW;
        bearConfig.y = bearConfig.y + deltaY / transform.renderH;

        console.log('Santa bear (normalized):', {
            x: bearConfig.x,
            y: bearConfig.y,
            scale: bearConfig.scale
        });
    }

    requestRender();
}

function handlePointerUp(monitorState, bearState) {
    if (!monitorState.dragging && !bearState.dragging) return;
    monitorState.dragging = false;
    bearState.dragging = false;
}