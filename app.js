import {
    ASSETS,
    SETTINGS_URL,
    DEFAULT_CITYSCAPE_CONFIG,
    DEFAULT_MONITOR_CONFIG,
    DEFAULT_BEAR_CONFIG,
    DEFAULT_PROP_CONFIGS
} from './config.js';
import { loadImage, loadConfig, computeCoverTransform } from './utils.js';
import { createMaskedBedroom, createMaskedMonitor } from './imageProcessing.js';
import { createMonitorState } from './monitor.js';
import { setupInteraction } from './interaction.js';
import { renderScene } from './render.js';
import { createSnowState, updateSnow } from './snow.js';
import { initAudio } from './audio.js';

const canvas = document.getElementById('main-canvas');
const ctx = canvas.getContext('2d');
const loader = document.getElementById('loader');

let bedroomImg = null;
let cityscapeImg = null;
let monitorImg = null;
let logoImg = null;
let bearImg = null;
let processedBedroom = null; // { canvas, windowBox }
let processedMonitor = null; // { canvas, windowBox, screenMaskCanvas }
let cityscapeConfig = { ...DEFAULT_CITYSCAPE_CONFIG };
let monitorConfig = { ...DEFAULT_MONITOR_CONFIG };
let monitorState = createMonitorState(monitorConfig);

// Generic props storage
const props = [
    { id: 'santa_bear', img: null, config: { ...DEFAULT_BEAR_CONFIG }, state: { x: DEFAULT_BEAR_CONFIG.x, y: DEFAULT_BEAR_CONFIG.y, dragging: false, rect: { x: 0, y: 0, w: 0, h: 0 } } },
    { id: 'rubiks_cube', img: null, config: { ...DEFAULT_PROP_CONFIGS.rubiks_cube }, state: { ...DEFAULT_PROP_CONFIGS.rubiks_cube, dragging: false, rect: {x:0,y:0,w:0,h:0} } },
    { id: 'cactus', img: null, config: { ...DEFAULT_PROP_CONFIGS.cactus }, state: { ...DEFAULT_PROP_CONFIGS.cactus, dragging: false, rect: {x:0,y:0,w:0,h:0} } },
    { id: 'books', img: null, config: { ...DEFAULT_PROP_CONFIGS.books }, state: { ...DEFAULT_PROP_CONFIGS.books, dragging: false, rect: {x:0,y:0,w:0,h:0} } },
    { id: 'alarm_clock', img: null, config: { ...DEFAULT_PROP_CONFIGS.alarm_clock }, state: { ...DEFAULT_PROP_CONFIGS.alarm_clock, dragging: false, rect: {x:0,y:0,w:0,h:0} } },
    { id: 'globe', img: null, config: { ...DEFAULT_PROP_CONFIGS.globe }, state: { ...DEFAULT_PROP_CONFIGS.globe, dragging: false, rect: {x:0,y:0,w:0,h:0} } }
];

let snowState = createSnowState();
let lastTime = 0;

// View panning state
let mouse = { x: 0.5, y: 0.5 };
let smoothMouse = { x: 0.5, y: 0.5 };

async function init() {
    try {
        resize();
        window.addEventListener('resize', resize);
        window.addEventListener('mousemove', (e) => {
            mouse.x = e.clientX / window.innerWidth;
            mouse.y = e.clientY / window.innerHeight;
        });

        // Initialize background music
        initAudio(ASSETS.music);

        // Interaction setup with multiple items
        const interactables = [
            { id: 'monitor', state: monitorState },
            ...props.map(p => ({ id: p.id, state: p.state }))
        ];

        setupInteraction(
            canvas,
            interactables,
            () => processedBedroom,
            () => {
                // Provide current transform for accurate dragging
                if (!processedBedroom) return null;
                return computeCoverTransform(
                    processedBedroom.canvas.width,
                    processedBedroom.canvas.height,
                    canvas.width,
                    canvas.height,
                    smoothMouse.x,
                    smoothMouse.y
                );
            }
        );

        const loadedImages = await Promise.all([
            loadImage(ASSETS.bedroom),
            loadImage(ASSETS.cityscape),
            loadConfig(SETTINGS_URL),
            loadImage(ASSETS.monitor),
            loadImage(ASSETS.logo),
            ...props.map(p => loadImage(ASSETS[p.id]))
        ]);

        bedroomImg = loadedImages[0];
        cityscapeImg = loadedImages[1];
        const settings = loadedImages[2];
        monitorImg = loadedImages[3];
        logoImg = loadedImages[4];
        
        // Assign loaded images to props
        props.forEach((p, index) => {
            p.img = loadedImages[5 + index];
        });

        if (settings) {
            console.log('Configuration loaded successfully:', settings);

            if (settings.cityscape) {
                const c = settings.cityscape;
                cityscapeConfig = {
                    scale: typeof c.scale === 'number' ? c.scale : DEFAULT_CITYSCAPE_CONFIG.scale,
                    offsetX: typeof c.offsetX === 'number' ? c.offsetX : DEFAULT_CITYSCAPE_CONFIG.offsetX,
                    offsetY: typeof c.offsetY === 'number' ? c.offsetY : DEFAULT_CITYSCAPE_CONFIG.offsetY
                };
            }

            if (settings.monitor) {
                const m = settings.monitor;
                monitorConfig = {
                    x: typeof m.x === 'number' ? m.x : DEFAULT_MONITOR_CONFIG.x,
                    y: typeof m.y === 'number' ? m.y : DEFAULT_MONITOR_CONFIG.y,
                    scale: typeof m.scale === 'number' ? m.scale : DEFAULT_MONITOR_CONFIG.scale,
                    zIndex: typeof m.zIndex === 'number' ? m.zIndex : DEFAULT_MONITOR_CONFIG.zIndex,
                    flipHorizontal: typeof m.flipHorizontal === 'boolean'
                        ? m.flipHorizontal
                        : DEFAULT_MONITOR_CONFIG.flipHorizontal,
                    blueScreen: {
                        scaleX: m.blueScreen && typeof m.blueScreen.scaleX === 'number'
                            ? m.blueScreen.scaleX
                            : DEFAULT_MONITOR_CONFIG.blueScreen.scaleX,
                        scaleY: m.blueScreen && typeof m.blueScreen.scaleY === 'number'
                            ? m.blueScreen.scaleY
                            : DEFAULT_MONITOR_CONFIG.blueScreen.scaleY,
                        offsetX: m.blueScreen && typeof m.blueScreen.offsetX === 'number'
                            ? m.blueScreen.offsetX
                            : DEFAULT_MONITOR_CONFIG.blueScreen.offsetX,
                        offsetY: m.blueScreen && typeof m.blueScreen.offsetY === 'number'
                            ? m.blueScreen.offsetY
                            : DEFAULT_MONITOR_CONFIG.blueScreen.offsetY,
                        color: typeof m.blueScreen === 'object' && typeof m.blueScreen.color === 'string'
                            ? m.blueScreen.color
                            : DEFAULT_MONITOR_CONFIG.blueScreen.color
                    }
                };
                monitorState.x = monitorConfig.x;
                monitorState.y = monitorConfig.y;
            }

            // Apply settings to props
            props.forEach(p => {
                if (settings[p.id]) {
                    const s = settings[p.id];
                    p.config = {
                        x: typeof s.x === 'number' ? s.x : p.config.x,
                        y: typeof s.y === 'number' ? s.y : p.config.y,
                        scale: typeof s.scale === 'number' ? s.scale : p.config.scale,
                        flipHorizontal: typeof s.flipHorizontal === 'boolean' ? s.flipHorizontal : p.config.flipHorizontal
                    };
                    p.state.x = p.config.x;
                    p.state.y = p.config.y;
                }
            });
        }

        processedBedroom = createMaskedBedroom(bedroomImg);
        processedMonitor = createMaskedMonitor(monitorImg);

        loader.classList.add('hidden');

        // Start continuous loop
        requestAnimationFrame(loop);
    } catch (e) {
        loader.textContent = 'Error loading assets.';
        console.error(e);
    }
}

function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    // Smooth mouse movement for panning with deadzone
    const targetPanX = applyPanDeadzone(mouse.x);
    const targetPanY = applyPanDeadzone(mouse.y);

    const smoothing = 0.05;
    smoothMouse.x += (targetPanX - smoothMouse.x) * smoothing;
    smoothMouse.y += (targetPanY - smoothMouse.y) * smoothing;

    // Clamp dt to avoid huge jumps
    const safeDt = Math.min(dt, 0.1);
    
    updateSnow(snowState, safeDt);

    renderCurrent(timestamp);
    requestAnimationFrame(loop);
}

function renderCurrent(timestamp) {
    renderScene(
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
        props, // Pass all props (bear + new items)
        timestamp,
        snowState,
        smoothMouse // Pass smoothed mouse as pan state
    );
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    if (processedBedroom) requestAnimationFrame(renderCurrent);
}

init();

function applyPanDeadzone(value, threshold = 0.25) {
    if (value < threshold) {
        return 0.5 * (value / threshold);
    }
    if (value > 1 - threshold) {
        return 0.5 + 0.5 * ((value - (1 - threshold)) / threshold);
    }
    return 0.5;
}