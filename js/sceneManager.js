import * as THREE from 'three';
import { gsap } from 'gsap';
import { CONFIG } from './config.js';

export class SceneManager {
    constructor() {
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.canvas = null;
        this.isAnimating = false;
    }

    async initialize() {
        try {
            this.createScene();
            this.createCamera();
            this.createRenderer();
            this.createLighting();
            this.createGround();
            
            console.log('🎨 3D scene initialized successfully');
            return true;
        } catch (error) {
            console.error('Scene initialization failed:', error);
            return false;
        }
    }

    createScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x87CEEB); // Sky blue
    }

    createCamera() {
        this.camera = new THREE.PerspectiveCamera(
            75, 
            window.innerWidth / window.innerHeight, 
            0.1, 
            1000
        );
        this.camera.position.set(0, 8, CONFIG.SCENE.cameraDistance);
        this.camera.lookAt(0, 2, 0);
    }

    createRenderer() {
        this.canvas = document.getElementById('main-canvas');
        this.renderer = new THREE.WebGLRenderer({ 
            canvas: this.canvas, 
            antialias: true, 
            preserveDrawingBuffer: true 
        });
        
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.setClearColor(0x87CEEB);
    }

    createLighting() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
        this.scene.add(ambientLight);

        // Main directional light
        const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
        directionalLight.position.set(10, 10, 5);
        directionalLight.castShadow = true;
        
        // Enhanced shadow settings for multiple characters
        directionalLight.shadow.mapSize.width = 4096;
        directionalLight.shadow.mapSize.height = 4096;
        directionalLight.shadow.camera.left = -20;
        directionalLight.shadow.camera.right = 20;
        directionalLight.shadow.camera.top = 20;
        directionalLight.shadow.camera.bottom = -20;
        directionalLight.shadow.camera.near = 0.1;
        directionalLight.shadow.camera.far = 50;
        
        this.scene.add(directionalLight);

        // Rim lighting for character separation
        const rimLight = new THREE.DirectionalLight(0x4488ff, 0.4);
        rimLight.position.set(-5, 8, -5);
        this.scene.add(rimLight);
    }

    createGround() {
        // Ground plane
        const groundGeometry = new THREE.PlaneGeometry(
            CONFIG.SCENE.groundSize, 
            CONFIG.SCENE.groundSize
        );
        const groundMaterial = new THREE.MeshLambertMaterial({ 
            color: 0x90EE90,
            transparent: true,
            opacity: 0.9
        });
        
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = 0;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Grid helper for reference
        const gridHelper = new THREE.GridHelper(
            CONFIG.SCENE.groundSize, 
            CONFIG.SCENE.groundSize, 
            0x888888, 
            0x444444
        );
        gridHelper.position.y = 0.01;
        this.scene.add(gridHelper);
    }

    startAnimation() {
        if (!this.isAnimating) {
            this.isAnimating = true;
            this.animate();
        }
    }

    animate() {
        if (!this.isAnimating) return;

        requestAnimationFrame(() => this.animate());

        if (this.renderer && this.scene && this.camera) {
            this.renderer.render(this.scene, this.camera);
        }
    }

    stopAnimation() {
        this.isAnimating = false;
    }

    handleResize() {
        if (this.camera && this.renderer) {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        }
    }

    resetCamera() {
        if (this.camera) {
            gsap.to(this.camera.position, { 
                duration: 1.5, 
                x: 0, 
                y: 8, 
                z: CONFIG.SCENE.cameraDistance 
            });
        }
    }

    // Camera control methods
    zoomCamera(zoomIn = true) {
        if (!this.camera) return;

        const currentZ = this.camera.position.z;
        const newZ = zoomIn ? Math.max(5, currentZ - 5) : Math.min(25, currentZ + 5);
        const newY = zoomIn ? Math.max(3, this.camera.position.y - 2) : Math.min(12, this.camera.position.y + 2);

        gsap.to(this.camera.position, {
            duration: 1.5,
            z: newZ,
            y: newY,
            ease: "power2.inOut"
        });

        return {
            success: true,
            message: `🎥 Camera ${zoomIn ? 'zoomed in' : 'zoomed out'}!`,
            zoom: zoomIn ? 'close' : 'wide'
        };
    }

    // Environment effects
    setTimeOfDay(hour) {
        // Change sky color based on time
        const colors = {
            dawn: 0xFFB6C1,    // Light pink
            day: 0x87CEEB,     // Sky blue  
            dusk: 0xFF7F50,    // Coral
            night: 0x191970    // Midnight blue
        };

        let targetColor;
        if (hour < 6) targetColor = colors.night;
        else if (hour < 9) targetColor = colors.dawn;
        else if (hour < 18) targetColor = colors.day;
        else if (hour < 21) targetColor = colors.dusk;
        else targetColor = colors.night;

        this.scene.background = new THREE.Color(targetColor);
    }

    // Particle effects (placeholder for future)
    addParticleEffect(position, type = 'sparkle') {
        // Future implementation for magical effects
        console.log(`Adding ${type} effect at position:`, position);
    }
}
