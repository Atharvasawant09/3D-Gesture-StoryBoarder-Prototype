// Global Configuration
export const CONFIG = {
    // Movement Settings - OPTIMIZED
    MOVEMENT: {
        holdTime: 400,        // Reduced from 600ms
        cooldownTime: 300,    // Reduced from 1000ms  
        switchCooldown: 800,  // Reduced from 2000ms
        minConfidence: 0.6,   // Reduced from 0.7 for faster detection
        moveDistance: 3,
        jumpHeight: 5,
        jumpDuration: 0.9,    // Faster jumps
        spinDuration: 1.2,    // Faster spins
        moveSpeed: 1.5        // Faster movement
    },

    // Voice Command Settings - OPTIMIZED
    VOICE: {
        language: 'en-US',
        continuous: true,
        interimResults: false,
        maxAlternatives: 1,      // Reduced for performance
        minConfidence: 0.6,      // Lower threshold for faster response
        autoRestart: true,
        commandTimeout: 2000,    // Faster timeout
        processingThrottle: 150  // Faster processing
    },

    // Performance Settings - NEW
    PERFORMANCE: {
        maxFPS: 60,
        renderDistance: 50,
        shadowMapSize: 1024,     // Reduced for performance
        antialias: false,        // Disabled for performance
        powerPreference: "high-performance"
    },

    // Recording Settings
    RECORDING: {
        maxDuration: 30,
        frameRate: 30,
        format: 'video/webm;codecs=vp8' // More compatible
    },

    // Camera Settings
    CAMERA: {
        width: 640,
        height: 480,
        facingMode: 'user'
    },

    // Scene Settings
    SCENE: {
        groundSize: 40,
        characterSpacing: 6,
        cameraDistance: 18
    }
};

// Gesture Thresholds - OPTIMIZED
export const GESTURE_THRESHOLDS = {
    pinch: 0.06,              // Slightly more forgiving
    okSign: { min: 0.03, max: 0.08 },
    pointing: 0.12,           // More responsive
    confidence: 0.6           // Lower for faster detection
};

// Application State
export const APP_STATE = {
    isInitialized: false,
    isRecording: false,
    isPlaying: false,
    isGestureMode: true,
    isVoiceMode: false,
    activeCharacterIndex: 0,
    currentTime: 0,
    performanceMode: true     // NEW: Enable performance optimizations
};
