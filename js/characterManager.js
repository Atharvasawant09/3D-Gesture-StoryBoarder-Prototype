import * as THREE from 'three';
import { gsap } from 'gsap';
import { CHARACTER_TYPES, CHARACTER_ACTIONS } from './characterTypes.js';
import { CONFIG } from './config.js';

export class CharacterManager {
    constructor(scene) {
        this.scene = scene;
        this.characters = [];
        this.characterStates = [];
        this.activeCharacterIndex = 0;
    }

    createAllCharacters() {
        CHARACTER_TYPES.forEach((type, index) => {
            const character = this.createCharacter(type, index);
            this.characters.push(character);
            
            // Initialize character state
            const spacing = CONFIG.SCENE.characterSpacing;
            const startX = -(CHARACTER_TYPES.length - 1) * spacing / 2;
            const initialX = startX + index * spacing;
            
            this.characterStates.push({
                position: { x: initialX, y: 0, z: 0 },
                groundLevel: 0,
                isJumping: false,
                isMoving: false,
                isSpinning: false,
                type: type.name
            });
            
            this.scene.add(character);
        });

        // Only the first character is initially visible
        this.setActiveCharacter(0);
        console.log('🎭 All characters created');
    }

    createCharacter(type, index) {
        const group = new THREE.Group();
        
        // Position characters
        const spacing = CONFIG.SCENE.characterSpacing;
        const startX = -(CHARACTER_TYPES.length - 1) * spacing / 2;
        group.position.set(startX + index * spacing, 0, 0);

        // Create character geometry based on type
        const bodyGeometry = new THREE.CylinderGeometry(0.6, 0.8, 2.8, 12);
        let bodyMaterial = this.createMaterial(type);

        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.y = 1.4;
        body.castShadow = true;
        group.add(body);

        // Head
        const headGeometry = new THREE.SphereGeometry(0.7, 16, 16);
        const headMaterial = new THREE.MeshLambertMaterial({ 
            color: type.name === 'Robot' ? 0xCCCCCC : 0xFFDBAC 
        });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 3.5;
        head.castShadow = true;
        group.add(head);

        // Eyes
        const eyeGeometry = new THREE.SphereGeometry(0.12, 8, 8);
        const eyeMaterial = new THREE.MeshLambertMaterial({ 
            color: type.properties.eyeColor,
            emissive: new THREE.Color(type.properties.eyeEmissive || 0x000000)
        });

        const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        leftEye.position.set(-0.25, 3.7, 0.6);
        group.add(leftEye);

        const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        rightEye.position.set(0.25, 3.7, 0.6);
        group.add(rightEye);

        // Add arms and legs
        this.addLimbs(group, type);

        // Store references
        group.body = body;
        group.head = head;
        group.characterType = type.name;
        group.characterIndex = index;
        group.visible = index === 0; // Only first character visible initially

        return group;
    }

    createMaterial(type) {
        const props = type.properties;
        
        switch (type.name) {
            case 'Robot':
                return new THREE.MeshPhongMaterial({ 
                    color: type.color,
                    shininess: 100,
                    metalness: props.metallic ? 0.8 : 0
                });
            case 'Ninja':
                return new THREE.MeshLambertMaterial({ 
                    color: type.color,
                    transparent: true,
                    opacity: props.opacity || 1.0
                });
            case 'Astronaut':
                return new THREE.MeshPhongMaterial({ 
                    color: type.color,
                    shininess: 50,
                    reflectivity: props.reflectivity || 0
                });
            case 'Wizard':
                return new THREE.MeshLambertMaterial({ 
                    color: type.color,
                    emissive: new THREE.Color(props.emissive || 0x000000)
                });
            default:
                return new THREE.MeshLambertMaterial({ color: type.color });
        }
    }

    addLimbs(group, type) {
        // Arms
        const armGeometry = new THREE.CylinderGeometry(0.15, 0.2, 2.2, 8);
        const armMaterial = type.name === 'Robot' ? 
            new THREE.MeshPhongMaterial({ color: 0x888888, shininess: 80 }) :
            new THREE.MeshLambertMaterial({ color: 0xFFDBAC });

        const leftArm = new THREE.Mesh(armGeometry, armMaterial);
        leftArm.position.set(-1.1, 2.0, 0);
        leftArm.castShadow = true;
        group.add(leftArm);

        const rightArm = new THREE.Mesh(armGeometry, armMaterial);
        rightArm.position.set(1.1, 2.0, 0);
        rightArm.castShadow = true;
        group.add(rightArm);

        // Legs
        const legGeometry = new THREE.CylinderGeometry(0.2, 0.25, 2.8, 8);
        const legMaterial = new THREE.MeshLambertMaterial({ color: 0x8B4513 });

        const leftLeg = new THREE.Mesh(legGeometry, legMaterial);
        leftLeg.position.set(-0.4, 1.4, 0);
        leftLeg.castShadow = true;
        group.add(leftLeg);

        const rightLeg = new THREE.Mesh(legGeometry, legMaterial);
        rightLeg.position.set(0.4, 1.4, 0);
        rightLeg.castShadow = true;
        group.add(rightLeg);

        // Store limb references
        group.leftArm = leftArm;
        group.rightArm = rightArm;
        group.leftLeg = leftLeg;
        group.rightLeg = rightLeg;
    }

    getActiveCharacter() {
        return this.characters[this.activeCharacterIndex];
    }

    setActiveCharacter(index) {
        if (index < 0 || index >= this.characters.length) return;

        // Hide all characters
        this.characters.forEach(char => {
            char.visible = false;
        });

        // Show active character and move to center
        const activeChar = this.characters[index];
        activeChar.visible = true;

        gsap.to(activeChar.position, {
            duration: 1.0,
            x: 0,
            z: 0,
            ease: "power2.out"
        });

        this.activeCharacterIndex = index;
        return CHARACTER_TYPES[index];
    }

    switchToNextCharacter() {
        const nextIndex = (this.activeCharacterIndex + 1) % this.characters.length;
        return this.setActiveCharacter(nextIndex);
    }

    isAnyCharacterBusy() {
        const state = this.characterStates[this.activeCharacterIndex];
        return state.isMoving || state.isJumping || state.isSpinning;
    }

    // Movement methods
    moveCharacter(direction) {
        const character = this.getActiveCharacter();
        const charIndex = character.characterIndex;
        const charState = this.characterStates[charIndex];

        if (charState.isMoving || charState.isJumping || charState.isSpinning) {
            return { success: false, message: 'Character is busy!' };
        }

        charState.isMoving = true;

        let newX = charState.position.x;
        let newZ = charState.position.z;
        
        switch (direction) {
            case 'left':
                newX = Math.max(-15, charState.position.x - CONFIG.MOVEMENT.moveDistance);
                break;
            case 'right':
                newX = Math.min(15, charState.position.x + CONFIG.MOVEMENT.moveDistance);
                break;
            case 'forward':
                newZ = Math.max(-15, charState.position.z - CONFIG.MOVEMENT.moveDistance);
                break;
            case 'backward':
                newZ = Math.min(15, charState.position.z + CONFIG.MOVEMENT.moveDistance);
                break;
        }

        gsap.to(character.position, {
            duration: CONFIG.MOVEMENT.moveSpeed,
            x: newX,
            z: newZ,
            ease: "power2.out",
            onComplete: () => {
                charState.isMoving = false;
                charState.position.x = newX;
                charState.position.z = newZ;
            }
        });

        this.addMovementAnimation(character, direction);
        
        return { 
            success: true, 
            message: `${character.characterType} moves ${direction}!`,
            position: { x: newX, z: newZ }
        };
    }

    jumpCharacter() {
        const character = this.getActiveCharacter();
        const charIndex = character.characterIndex;
        const charState = this.characterStates[charIndex];
        const charType = CHARACTER_TYPES[charIndex];

        if (charState.isJumping || charState.isMoving || charState.isSpinning) {
            return { success: false, message: 'Character is busy!' };
        }

        charState.isJumping = true;
        
        const jumpHeight = CONFIG.MOVEMENT.jumpHeight * charType.properties.jumpMultiplier;

        gsap.to(character.position, {
            duration: CONFIG.MOVEMENT.jumpDuration / 2,
            y: charState.groundLevel + jumpHeight,
            ease: "power2.out"
        }).then(() => {
            gsap.to(character.position, {
                duration: CONFIG.MOVEMENT.jumpDuration / 2,
                y: charState.groundLevel,
                ease: "power2.in",
                onComplete: () => {
                    charState.isJumping = false;
                    charState.position.y = charState.groundLevel;
                }
            });
        });

        this.addJumpAnimation(character);

        return { 
            success: true, 
            message: `${character.characterType} jumps ${jumpHeight}m high!`,
            height: jumpHeight
        };
    }

    spinCharacter() {
        const character = this.getActiveCharacter();
        const charIndex = character.characterIndex;
        const charState = this.characterStates[charIndex];
        const charType = CHARACTER_TYPES[charIndex];

        if (charState.isSpinning || charState.isMoving || charState.isJumping) {
            return { success: false, message: 'Character is busy!' };
        }

        charState.isSpinning = true;
        
        const spins = 4 * charType.properties.spinMultiplier;

        gsap.to(character.rotation, {
            duration: CONFIG.MOVEMENT.spinDuration,
            y: Math.PI * spins,
            ease: "power2.inOut",
            onComplete: () => {
                charState.isSpinning = false;
                character.rotation.y = 0;
            }
        });

        this.addSpinAnimation(character);

        return { 
            success: true, 
            message: `${character.characterType} spins ${spins/2} times!`,
            spins: spins/2
        };
    }

    actionPose() {
        const character = this.getActiveCharacter();
        const actionType = CHARACTER_ACTIONS[character.characterType];
        
        // Character-specific poses
        switch (character.characterType) {
            case 'Robot':
                this.robotSalute(character);
                break;
            case 'Ninja':
                this.ninjaStealthPose(character);
                break;
            case 'Wizard':
                this.wizardSpellCast(character);
                break;
            default:
                this.heroicPose(character);
        }

        return { 
            success: true, 
            message: `${character.characterType} performs ${actionType.pose}!`
        };
    }

    // Animation helpers
    addMovementAnimation(character, direction) {
        if (character.leftArm && character.rightArm) {
            gsap.to(character.leftArm.rotation, {
                duration: CONFIG.MOVEMENT.moveSpeed / 2,
                x: 0.5,
                ease: "power2.out",
                yoyo: true,
                repeat: 1
            });

            gsap.to(character.rightArm.rotation, {
                duration: CONFIG.MOVEMENT.moveSpeed / 2,
                x: -0.5,
                ease: "power2.out",
                yoyo: true,
                repeat: 1
            });
        }
    }

    addJumpAnimation(character) {
        gsap.to(character.rotation, {
            duration: CONFIG.MOVEMENT.jumpDuration,
            x: Math.PI * 0.8,
            ease: "power2.out",
            yoyo: true,
            repeat: 1
        });
    }

    addSpinAnimation(character) {
        if (character.leftArm && character.rightArm) {
            gsap.to(character.leftArm.rotation, {
                duration: CONFIG.MOVEMENT.spinDuration,
                z: 1.5,
                ease: "power2.inOut",
                yoyo: true,
                repeat: 1
            });

            gsap.to(character.rightArm.rotation, {
                duration: CONFIG.MOVEMENT.spinDuration,
                z: -1.5,
                ease: "power2.inOut",
                yoyo: true,
                repeat: 1
            });
        }
    }

    // Character-specific poses
    robotSalute(character) {
        gsap.to(character.rightArm.rotation, {
            duration: 1.0,
            z: -1.5,
            x: 0.5,
            ease: "power2.inOut",
            yoyo: true,
            repeat: 1
        });
    }

    ninjaStealthPose(character) {
        gsap.to(character.position, {
            duration: 0.5,
            y: -0.5,
            ease: "power2.out",
            yoyo: true,
            repeat: 1
        });
    }

    wizardSpellCast(character) {
        gsap.to([character.leftArm.rotation, character.rightArm.rotation], {
            duration: 1.2,
            x: -1.2,
            ease: "power2.inOut",
            yoyo: true,
            repeat: 1
        });
    }

    heroicPose(character) {
        gsap.to([character.leftArm.rotation, character.rightArm.rotation], {
            duration: 1.0,
            z: 0.8,
            x: 0.3,
            ease: "power2.inOut",
            yoyo: true,
            repeat: 1
        });
    }

    resetAllCharacters() {
        this.characters.forEach((char, index) => {
            const spacing = CONFIG.SCENE.characterSpacing;
            const startX = -(CHARACTER_TYPES.length - 1) * spacing / 2;

            gsap.to(char.position, {
                duration: 1.5,
                x: startX + index * spacing,
                y: 0,
                z: 0,
                ease: "power2.inOut"
            });

            gsap.to(char.rotation, {
                duration: 1.5,
                x: 0,
                y: 0,
                z: 0,
                ease: "power2.inOut"
            });

            this.characterStates[index] = {
                position: { x: startX + index * spacing, y: 0, z: 0 },
                groundLevel: 0,
                isJumping: false,
                isMoving: false,
                isSpinning: false,
                type: CHARACTER_TYPES[index].name
            };

            char.visible = index === 0;
        });

        this.activeCharacterIndex = 0;
    }
}
