export const ASSETS = {
    bedroom: '/create-a-cozy-lofistyle-bedroom-interior.jpg',
    cityscape: '/create-a-lofistyle-cityscape-scene-in-so.jpg',
    monitor: '/old-school-computer-monitor-solid-black-.png',
    logo: '/Windows_Logo_(1992-2001).svg.png',
    santa_bear: '/christmas-white-with-red-santa-hat-sitti.png',
    rubiks_cube: '/rubiks_cube.png',
    cactus: '/cactus.png',
    books: '/books.png',
    alarm_clock: '/alarm_clock.png',
    globe: '/globe.png',
    music: '/Cozy Nights - Lo-Fi Sleigh Ride (Extended 1) - Sonauto.ogg'
};

export const SETTINGS_URL = '/settings.json';

export const DETECTION_CONFIG = {
    darkThreshold: 55,
    minXRatio: 0.3
};

export const DEFAULT_CITYSCAPE_CONFIG = {
    scale: 1.0,
    offsetX: 0.0,
    offsetY: 0.0
};

export const DEFAULT_MONITOR_CONFIG = {
    x: 0.5,
    y: 0.65,
    scale: 0.25,
    zIndex: 10,
    flipHorizontal: false,
    blueScreen: {
        scaleX: 1.0,
        scaleY: 1.0,
        offsetX: 0.0,
        offsetY: 0.0,
        color: '#0044ff'
    }
};

export const DEFAULT_BEAR_CONFIG = {
    x: 0.5,
    y: 0.7,
    scale: 0.2,
    flipHorizontal: false
};

export const DEFAULT_PROP_CONFIGS = {
    rubiks_cube: { x: 0.75, y: 0.45, scale: 0.12, flipHorizontal: true },
    cactus: { x: 0.85, y: 0.4, scale: 0.12, flipHorizontal: false },
    books: { x: 0.7, y: 0.3, scale: 0.15, flipHorizontal: false },
    alarm_clock: { x: 0.8, y: 0.55, scale: 0.1, flipHorizontal: false },
    globe: { x: 0.65, y: 0.25, scale: 0.15, flipHorizontal: false }
};

