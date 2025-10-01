import { GESTURE_THRESHOLDS } from './config.js';

export class GestureRecognizer {
    constructor() {
        this.hands = null;
        this.isInitialized = false;
        this.camera = null;
        this.resultCallback = null;
    }

    async initialize() {
        try {
            if (typeof Hands === 'undefined') {
                console.warn('MediaPipe Hands not available');
                return false;
            }

            console.log('Initializing MediaPipe Hands...');
            
            this.hands = new Hands({
                locateFile: (file) => {
                    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
                }
            });

            await this.hands.setOptions({
                maxNumHands: 1,
                modelComplexity: 1,
                minDetectionConfidence: 0.7,
                minTrackingConfidence: 0.6
            });

            this.isInitialized = true;
            console.log('✅ MediaPipe Hands initialized successfully');
            return true;
            
        } catch (error) {
            console.error('❌ MediaPipe Hands initialization failed:', error);
            this.isInitialized = false;
            return false;
        }
    }

    setResultCallback(callback) {
        this.resultCallback = callback;
        if (this.hands) {
            this.hands.onResults(callback);
            console.log('🔗 Gesture callback connected');
        }
    }

    async setupCamera(videoElement) {
        if (!this.hands || typeof Camera === 'undefined') {
            console.warn('MediaPipe Camera not available, falling back to manual processing');
            return false;
        }

        try {
            console.log('Setting up MediaPipe Camera...');
            
            this.camera = new Camera(videoElement, {
                onFrame: async () => {
                    if (this.hands && this.isInitialized && videoElement.readyState >= 2) {
                        try {
                            await this.hands.send({ image: videoElement });
                        } catch (error) {
                            console.warn('Frame processing error:', error);
                        }
                    }
                },
                width: 640,
                height: 480
            });
            
            await this.camera.start();
            console.log('✅ MediaPipe Camera started successfully');
            return true;
            
        } catch (error) {
            console.warn('MediaPipe Camera setup failed:', error);
            return false;
        }
    }

    async processFrame(videoElement) {
        if (this.hands && this.isInitialized && videoElement.readyState >= 2) {
            try {
                await this.hands.send({ image: videoElement });
            } catch (error) {
                console.warn('Direct frame processing error:', error);
            }
        }
    }

    recognizeGesture(landmarks) {
    if (!landmarks) return { type: 'none', confidence: 0 };

    const wrist = landmarks[0];
    const thumbTip = landmarks[4];
    const thumbMcp = landmarks[2];
    const indexTip = landmarks[8];
    const indexPip = landmarks[6];
    const indexMcp = landmarks[5];
    const middleTip = landmarks[12];
    const middlePip = landmarks[10];
    const middleMcp = landmarks[9];
    const ringTip = landmarks[16];
    const ringPip = landmarks[14];
    const pinkyTip = landmarks[20];
    const pinkyPip = landmarks[18];

    // Helper functions
    const isFingerExtended = (tipIndex, pipIndex) => {
        return landmarks[tipIndex].y < landmarks[pipIndex].y;
    };

    const distance = (p1, p2) => {
        return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
    };

    const fingersUp = [
        isFingerExtended(8, 6),   // Index
        isFingerExtended(12, 10), // Middle  
        isFingerExtended(16, 14), // Ring
        isFingerExtended(20, 18)  // Pinky
    ];

    const extendedCount = fingersUp.filter(f => f).length;
    const thumbUp = thumbTip.y < thumbMcp.y;

    // ==============================================
    // FIXED GESTURE RECOGNITION - PROPER PRIORITY ORDER
    // ==============================================

    // 1. Pinch gesture (forward movement) - HIGHEST PRIORITY
    const pinchDistance = distance(thumbTip, indexTip);
    if (pinchDistance < GESTURE_THRESHOLDS.pinch) {
        return { type: 'pinch', confidence: 0.95 };
    }

    // 2. Open palm (backward movement) - All 5 fingers extended
    if (extendedCount === 4 && thumbUp) {
        return { type: 'open_palm', confidence: 0.95 };
    }

    // 3. 🔧 FIXED PEACE SIGN (jump) - Index + Middle up, Ring + Pinky down
    // REMOVED thumbUp restriction - thumb position doesn't matter
    if (extendedCount === 2 && fingersUp[0] && fingersUp[1] && !fingersUp[2] && !fingersUp[3]) {
        // Make sure fingers are reasonably separated (not accidentally pinched)
        const fingerSeparation = Math.abs(indexTip.x - middleTip.x);
        if (fingerSeparation > 0.02) {
            return { type: 'peace_sign', confidence: 0.95 };
        }
    }

    // 4. Index finger UP (record toggle) - Only index up, all others down including thumb
    if (extendedCount === 1 && fingersUp[0] && !fingersUp[1] && !fingersUp[2] && !fingersUp[3] && !thumbUp) {
        // Make sure index finger is pointing UP (vertical) not sideways
        const indexPointingUp = indexTip.y < indexMcp.y;
        const indexVertical = Math.abs(indexTip.x - indexMcp.x) < 0.06; // More forgiving
        
        if (indexPointingUp && indexVertical) {
            return { type: 'index_up', confidence: 0.95 };
        }
    }

    // 5. Pointing gestures (left/right movement) - Index pointing sideways
    if (extendedCount === 1 && fingersUp[0] && !thumbUp) {
        const deltaX = indexTip.x - wrist.x;
        const indexHorizontal = Math.abs(indexTip.y - indexMcp.y) < 0.04; // Finger is horizontal
        
        // Only detect as pointing if finger is clearly horizontal and extended far enough
        if (indexHorizontal && Math.abs(deltaX) > GESTURE_THRESHOLDS.pointing) {
            if (deltaX > 0) {
                return { type: 'point_right', confidence: 0.95 };
            } else {
                return { type: 'point_left', confidence: 0.95 };
            }
        }
    }

    // 6. Thumbs up (character switch)
    if (thumbUp && extendedCount === 0) {
        return { type: 'thumbs_up', confidence: 0.9 };
    }

    // 7. Rock sign (spin) - Index + Pinky up, Middle + Ring down
    if (extendedCount === 2 && fingersUp[0] && !fingersUp[1] && !fingersUp[2] && fingersUp[3]) {
        // Make sure there's clear separation between index and pinky
        const indexPinkyDistance = distance(indexTip, pinkyTip);
        if (indexPinkyDistance > 0.08) {
            return { type: 'rock_sign', confidence: 0.95 };
        }
    }

    // 8. Shaka/Hang loose sign (action pose) - Thumb + Pinky only
    if (thumbUp && extendedCount === 1 && !fingersUp[0] && !fingersUp[1] && !fingersUp[2] && fingersUp[3]) {
        return { type: 'shaka_sign', confidence: 0.95 };
    }

    return { type: 'none', confidence: 0 };
}


    cleanup() {
        if (this.camera) {
            this.camera.stop();
        }
        this.isInitialized = false;
        console.log('🧹 Gesture recognizer cleaned up');
    }
}
