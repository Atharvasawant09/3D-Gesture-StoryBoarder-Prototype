// Global Configuration
export const CONFIG = {
    // Movement Settings
    MOVEMENT: {
        holdTime: 600,
        cooldownTime: 1000,
        switchCooldown: 2000,
        minConfidence: 0.7,
        moveDistance: 3,
        jumpHeight: 5,
        jumpDuration: 1.4,
        spinDuration: 2.0,
        moveSpeed: 1.2
    },

    // Recording Settings
    RECORDING: {
        maxDuration: 30, // seconds
        frameRate: 30,
        format: 'video/webm;codecs=vp9'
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

// Gesture Thresholds
export const GESTURE_THRESHOLDS = {
    pinch: 0.05,
    okSign: { min: 0.03, max: 0.08 },
    pointing: 0.15,
    confidence: 0.7
};

// Application State
export const APP_STATE = {
    isInitialized: false,
    isRecording: false,
    isPlaying: false,
    isGestureMode: true,
    activeCharacterIndex: 0,
    currentTime: 0
};
