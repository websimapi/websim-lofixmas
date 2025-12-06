import {
    ASSETS,
    CONFIG_URL,
    MONITOR_CONFIG_URL,
    DEFAULT_CITYSCAPE_CONFIG,
    DEFAULT_MONITOR_CONFIG
} from './config.js';
import { loadImage, loadConfig } from './utils.js';
import { createMaskedBedroom, createMaskedMonitor } from './imageProcessing.js';
import { createMonitorState } from './monitor.js';
import { setupInteraction } from './interaction.js';
import { renderScene } from './render.js';
import { createSnowState, updateSnow } from './snow.js';

const canvas = document.getElementById('main-canvas');
const ctx = canvas.getContext('2d');
const loader = document.getElementById('loader');

let bedroomImg = null;
let cityscapeImg = null;
let monitorImg = null;
let logoImg = null;
let processedBedroom = null; // { canvas, windowBox }
let processedMonitor = null; // { canvas, windowBox, screenMaskCanvas }
let cityscapeConfig = { ...DEFAULT_CITYSCAPE_CONFIG };
let monitorConfig = { ...DEFAULT_MONITOR_CONFIG };
let monitorState = createMonitorState(monitorConfig);
let snowState = createSnowState();
let lastTime = 0;

async function init() {
    try {
        resize();
        window.addEventListener('resize', resize);

        // Interaction no longer needs to request render explicitly if we loop
        setupInteraction(
            canvas,
            monitorState,
            () => processedBedroom,
            monitorConfig,
            () => {} // No-op for requestRender, as we will loop
        );

        const [bedroom, cityscape, cityConf, monitor, monConf, logo] = await Promise.all([
            loadImage(ASSETS.bedroom),
            loadImage(ASSETS.cityscape),
            loadConfig(CONFIG_URL),
            loadImage(ASSETS.monitor),
            loadConfig(MONITOR_CONFIG_URL),
            loadImage(ASSETS.logo)
        ]);

        bedroomImg = bedroom;
        cityscapeImg = cityscape;
        monitorImg = monitor;
        logoImg = logo;

        if (cityConf && typeof cityConf === 'object') {
            cityscapeConfig = {
                scale: typeof cityConf.scale === 'number' ? cityConf.scale : DEFAULT_CITYSCAPE_CONFIG.scale,
                offsetX: typeof cityConf.offsetX === 'number' ? cityConf.offsetX : DEFAULT_CITYSCAPE_CONFIG.offsetX,
                offsetY: typeof cityConf.offsetY === 'number' ? cityConf.offsetY : DEFAULT_CITYSCAPE_CONFIG.offsetY
            };
        }

        if (monConf && typeof monConf === 'object') {
            monitorConfig = {
                x: typeof monConf.x === 'number' ? monConf.x : DEFAULT_MONITOR_CONFIG.x,
                y: typeof monConf.y === 'number' ? monConf.y : DEFAULT_MONITOR_CONFIG.y,
                scale: typeof monConf.scale === 'number' ? monConf.scale : DEFAULT_MONITOR_CONFIG.scale,
                zIndex: typeof monConf.zIndex === 'number' ? monConf.zIndex : DEFAULT_MONITOR_CONFIG.zIndex,
                flipHorizontal: typeof monConf.flipHorizontal === 'boolean'
                    ? monConf.flipHorizontal
                    : DEFAULT_MONITOR_CONFIG.flipHorizontal,
                blueScreen: {
                    scaleX: monConf.blueScreen && typeof monConf.blueScreen.scaleX === 'number'
                        ? monConf.blueScreen.scaleX
                        : DEFAULT_MONITOR_CONFIG.blueScreen.scaleX,
                    scaleY: monConf.blueScreen && typeof monConf.blueScreen.scaleY === 'number'
                        ? monConf.blueScreen.scaleY
                        : DEFAULT_MONITOR_CONFIG.blueScreen.scaleY,
                    offsetX: monConf.blueScreen && typeof monConf.blueScreen.offsetX === 'number'
                        ? monConf.blueScreen.offsetX
                        : DEFAULT_MONITOR_CONFIG.blueScreen.offsetX,
                    offsetY: monConf.blueScreen && typeof monConf.blueScreen.offsetY === 'number'
                        ? monConf.blueScreen.offsetY
                        : DEFAULT_MONITOR_CONFIG.blueScreen.offsetY,
                    color: typeof monConf.blueScreen === 'object' && typeof monConf.blueScreen.color === 'string'
                        ? monConf.blueScreen.color
                        : DEFAULT_MONITOR_CONFIG.blueScreen.color
                }
            };

            monitorState.x = monitorConfig.x;
            monitorState.y = monitorConfig.y;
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
        timestamp,
        snowState
    );
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    if (processedBedroom) requestAnimationFrame(renderCurrent);
}

init();