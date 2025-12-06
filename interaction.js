import { computeCoverTransform } from './utils.js';

export function setupInteraction(canvas, items, getProcessedBedroom) {
    let activeItem = null;

    const handleDown = (e) => {
        const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
        const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
        
        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        // Iterate backwards (assuming last item is rendered on top)
        for (let i = items.length - 1; i >= 0; i--) {
            const item = items[i];
            const state = item.state;
            
            if (
                state.rect &&
                x >= state.rect.x &&
                x <= state.rect.x + state.rect.w &&
                y >= state.rect.y &&
                y <= state.rect.y + state.rect.h
            ) {
                activeItem = item;
                state.dragging = true;
                state.dragStart = { x, y };
                state.basePos = { x: state.x, y: state.y };
                
                if (e.type === 'touchstart') e.preventDefault();
                break;
            }
        }
    };

    const handleMove = (e) => {
        if (!activeItem) return;
        const state = activeItem.state;
        if (!state.dragging) return;

        const processedBedroom = getProcessedBedroom();
        if (!processedBedroom) return;

        if (e.type === 'touchmove') e.preventDefault();

        const clientX = e.clientX || (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
        const clientY = e.clientY || (e.touches && e.touches[0] ? e.touches[0].clientY : 0);

        const rect = canvas.getBoundingClientRect();
        const currentX = clientX - rect.left;
        const currentY = clientY - rect.top;

        const deltaX = currentX - state.dragStart.x;
        const deltaY = currentY - state.dragStart.y;

        const { canvas: bedroomCanvas } = processedBedroom;
        const transform = computeCoverTransform(
            bedroomCanvas.width,
            bedroomCanvas.height,
            canvas.width,
            canvas.height
        );

        state.x = state.basePos.x + deltaX / transform.renderW;
        state.y = state.basePos.y + deltaY / transform.renderH;

        console.log(`Position [${activeItem.id}]:`, {
            x: state.x,
            y: state.y
        });
    };

    const handleUp = () => {
        if (activeItem) {
            activeItem.state.dragging = false;
            activeItem = null;
        }
    };

    canvas.addEventListener('mousedown', handleDown);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);

    canvas.addEventListener('touchstart', handleDown, { passive: false });
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleUp);
}