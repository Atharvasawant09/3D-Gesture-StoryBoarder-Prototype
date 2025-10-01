// Character Type Definitions
export const CHARACTER_TYPES = [
    {
        name: 'Robot',
        emoji: '🤖',
        color: 0x4169E1,
        properties: {
            metallic: true,
            eyeColor: 0xff0000,
            eyeEmissive: 0x440000,
            jumpMultiplier: 1.0,
            spinMultiplier: 0.75,
            movementStyle: 'mechanical'
        }
    },
    {
        name: 'Ninja',
        emoji: '🥷',
        color: 0x2C2C2C,
        properties: {
            stealth: true,
            opacity: 0.9,
            eyeColor: 0x000000,
            jumpMultiplier: 1.2,
            spinMultiplier: 1.5,
            movementStyle: 'stealth'
        }
    },
    {
        name: 'Astronaut',
        emoji: '👨‍🚀',
        color: 0xFFFFFF,
        properties: {
            space: true,
            reflectivity: 0.3,
            eyeColor: 0x000000,
            jumpMultiplier: 1.5,
            spinMultiplier: 1.0,
            movementStyle: 'floating'
        }
    },
    {
        name: 'Wizard',
        emoji: '🧙‍♂️',
        color: 0x800080,
        properties: {
            magic: true,
            emissive: 0x200020,
            eyeColor: 0x000000,
            jumpMultiplier: 1.3,
            spinMultiplier: 1.2,
            movementStyle: 'magical'
        }
    }
];

// Character Action Definitions
export const CHARACTER_ACTIONS = {
    Robot: {
        pose: 'salute',
        specialMove: 'mechanical_dance',
        soundEffect: 'robot_beep'
    },
    Ninja: {
        pose: 'stealth_crouch',
        specialMove: 'shadow_dash',
        soundEffect: 'ninja_swoosh'
    },
    Astronaut: {
        pose: 'space_float',
        specialMove: 'zero_gravity_flip',
        soundEffect: 'space_radio'
    },
    Wizard: {
        pose: 'spell_cast',
        specialMove: 'magic_sparkle',
        soundEffect: 'magic_chime'
    }
};
