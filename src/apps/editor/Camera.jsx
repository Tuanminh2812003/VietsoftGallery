import { useThree, useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OBB } from 'three/examples/jsm/math/OBB.js';

// Mobile device detection
const isMobileDevice = () => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
        ('ontouchstart' in window) ||
        (window.innerWidth <= 768);
};

// Camera sensitivity constants
const SENSITIVITY = {
    PC: 0.005,      // Default sensitivity for PC
    MOBILE: 0.005   // Higher sensitivity for mobile
};

// Movement and zoom speed constants
const MOVEMENT_SPEED = {
    PC: 5,          // Default movement speed for PC
    MOBILE: 5       // Slower movement speed for mobile
};

const ZOOM_SPEED = {
    PC: 0.4,        // Default zoom speed for PC
    MOBILE: 0.4     // Slower zoom speed for mobile
};

// Maximum allowed height change to prevent camera jumping
const MAX_HEIGHT_CHANGE = 0.05; // Increased from 0.01 for faster response
// Maximum height difference that can be climbed (prevents climbing onto tall objects)
const CAMERA_HEIGHT = 1.7; // Camera height from ground

// Height interpolation speeds
const HEIGHT_LERP_SPEED = 3.0; // Units per second for height adjustments
const FAST_HEIGHT_LERP_SPEED = 6.0; // Faster speed for quick movement.

export const CameraMovement = ({ 
    gizmoActive, 
    disableMovement, 
    mode, 
    cameraTarget, 
    GROUND_LEVEL, 
    wallBoxes, 
    spawnPositions, 
    spawnRotations,
    cameraLookAtTarget,
    imageLerpFlag,
    mobileInput = { move: { x: 0, y: 0 } },
    tourMode = false,
    tourPlaying = false,
    onTourInterrupted,
    onCameraMovement,
    onHideAnyInfoPanel,
    isTeleportingToImage,
    detectGroundHeight,
    onCancelCameraTarget,
    maxClimbableHeight,
    legacyEditMovement = false
}) => {
    const MAX_CLIMBABLE_HEIGHT = maxClimbableHeight || 0.2; // Increased from 0.2 for better stair climbing
    const { camera, gl } = useThree();
    useEffect(() => {
        const el = gl.domElement;
        
        // Disable iOS system gestures while touching WebGL canvas
        el.style.touchAction = 'none';
        el.style.webkitUserSelect = 'none';
        el.style.webkitTouchCallout = 'none';
        el.style.userSelect = 'none';
        
        // Prevent Safari "rubber band" scroll
        const preventBounce = (e) => {
            if (e.cancelable) e.preventDefault();
        };
        window.addEventListener('touchmove', preventBounce, { passive: false });

        return () => {
            window.removeEventListener('touchmove', preventBounce);
        };
    }, [gl]);

    useEffect(() => {
        const preventNavigationGesture = (e) => {
            const touch = e.touches[0];
            if (touch && (touch.clientX < 30 || touch.clientY < 30)) {
            if (e.cancelable) e.preventDefault();
            }
        };
        window.addEventListener('touchstart', preventNavigationGesture, { passive: true });
        return () => window.removeEventListener('touchstart', preventNavigationGesture);
    }, []);

    const pressedKeys = useRef(new Set());
    const CAMERA_RADIUS = 1;
    const isPointerDown = useRef(false);
    const lastPointer = useRef({ x: 30, y: 0 });
    const yaw = useRef(0);
    const pitch = useRef(0);
    const prevMode = useRef(mode);
    const initializedRef = useRef(false);
    const [isAtImageTarget, setIsAtImageTarget] = useState(false);
    const lastTargetPos = useRef(null);
    const lastTargetQuat = useRef(null);

    const targetBlockedRef = useRef(false);

    // Mobile input refs
    const mobileMove = useRef({ x: 0, y: 0 });
    
    // Detect mobile device and set appropriate sensitivity
    const isMobile = isMobileDevice();
    const cameraSensitivity = isMobile ? SENSITIVITY.MOBILE : SENSITIVITY.PC;
    const moveSpeed = isMobile ? MOVEMENT_SPEED.MOBILE : MOVEMENT_SPEED.PC;
    const zoomSpeed = isMobile ? ZOOM_SPEED.MOBILE : ZOOM_SPEED.PC;

    const dirRef = useRef(new THREE.Vector3());
    const rightRef = useRef(new THREE.Vector3());
    const rotationTouchId = useRef(null);

    // Movement damping references
    const currentMovement = useRef(new THREE.Vector3());
    const targetMovement = useRef(new THREE.Vector3());
    const currentEditMovement = useRef(new THREE.Vector3());
    const targetEditMovement = useRef(new THREE.Vector3());

    // Height interpolation system
    const targetGroundHeight = useRef(0); // The "real" ground height we want to reach
    const isHeightInitialized = useRef(false); // Track if we've set initial height

    // Listen for image lerp trigger
    useEffect(() => {
        setIsAtImageTarget(false);
    }, [imageLerpFlag]);

    useEffect(() => {
        const panel = document.getElementById('image-info-panel');
        const btn = document.getElementById('panel-toggle-btn');
        if (!panel || !btn) return;

        // Helper to toggle panel
        const togglePanel = () => {
            if (panel.style.display === 'flex') {
                panel.style.display = 'none';
                btn.textContent = 'Show Info';
            } else {
                panel.style.display = 'flex';
                btn.textContent = 'Hide Info';
            }
        }

        btn.onclick = togglePanel;

        if (isAtImageTarget) {
            btn.style.display = 'block';
            panel.style.display = 'none';
            btn.textContent = 'Show Info';
        } else {
            btn.style.display = 'none';
            panel.style.display = 'none';
        }

        // Cleanup
        return () => { btn.onclick = null; };
        
    }, [isAtImageTarget]);

    // Initialize yaw/pitch from camera
    useEffect(() => {
        if (spawnPositions.length > 0 && !initializedRef.current) {
            // Đặt vị trí camera
            camera.position.set(
            spawnPositions[0][0],
            GROUND_LEVEL,
            spawnPositions[0][2]
            );

            const rot = spawnRotations[0] || [0, 0, 0];

            // Tạo Euler từ spawn rotation
            const eulerSpawn = new THREE.Euler(
            THREE.MathUtils.degToRad(rot[0]),
            THREE.MathUtils.degToRad(rot[1]),
            THREE.MathUtils.degToRad(rot[2]),
            "YXZ"
            );

            // Convert qua quaternion để chuẩn hóa
            const quatSpawn = new THREE.Quaternion().setFromEuler(eulerSpawn);

            // Convert lại Euler (YXZ) để tách yaw/pitch đúng
            const euler = new THREE.Euler().setFromQuaternion(quatSpawn, "YXZ");

            // Lấy yaw/pitch
            yaw.current = euler.y;
            pitch.current = (mode === "view") ? 0 : euler.x;

            // Áp quaternion ban đầu cho camera
            camera.quaternion.setFromEuler(new THREE.Euler(pitch.current, yaw.current, 0, "YXZ"));

            initializedRef.current = true;
        }
        }, [camera, GROUND_LEVEL, spawnPositions, spawnRotations, mode]);


    // Update mobile input values
    useEffect(() => {
        mobileMove.current = mobileInput.move || { x: 0, y: 0 };
        
        // Cancel camera target when joystick movement starts
        if (mobileInput.move && (mobileInput.move.x !== 0 || mobileInput.move.y !== 0)) {
            if (cameraTarget.current && !tourMode && onCancelCameraTarget) {
                onCancelCameraTarget();
            }
        }
    }, [mobileInput, tourMode, onCancelCameraTarget]);

    // Track previous tour mode state to detect when tour mode ends
    const prevTourMode = useRef(tourMode);
    
    // Update yaw/pitch when tour mode ends to preserve camera orientation
    useEffect(() => {
        if (prevTourMode.current && !tourMode) {
            // Tour mode just ended - preserve current camera orientation
            const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
            yaw.current = euler.y;
            pitch.current = euler.x;
        }
        prevTourMode.current = tourMode;
    }, [tourMode, camera]);

    // Mouse drag to rotate camera
    useEffect(() => {
        const handlePointerDown = (e) => {
            // Don't handle pointer events if user is typing
            if (isUserTyping()) return;
            
            const joystickEl = document.querySelector('.mobile-joystick');
            if (joystickEl) {
                const rect = joystickEl.getBoundingClientRect();
                if (
                e.clientX >= rect.left &&
                e.clientX <= rect.right &&
                e.clientY >= rect.top &&
                e.clientY <= rect.bottom
                ) {
                return; // bỏ qua nếu nằm trong joystick
                }
            }

            // Nếu không chạm trong joystick thì cho phép camera xoay
            rotationTouchId.current = e.pointerId;
            isPointerDown.current = true;
            lastPointer.current = { x: e.clientX, y: e.clientY };
        };

        const handlePointerUp = (e) => {
            if (e.pointerId === rotationTouchId.current) {
            isPointerDown.current = false;
            rotationTouchId.current = null;
            }
        };
        const handlePointerMove = (e) => {
            if (!isPointerDown.current || e.pointerId !== rotationTouchId.current) return;
            if (gizmoActive.current) return;
            
            // Disable camera rotation during tour mode
            if (tourMode) return;

            const now = performance.now();
            if (handlePointerMove.lastTime && now - handlePointerMove.lastTime < 16) return; // ~60fps
            handlePointerMove.lastTime = now;

            const dx = e.clientX - lastPointer.current.x;
            const dy = e.clientY - lastPointer.current.y;
            lastPointer.current = { x: e.clientX, y: e.clientY };

            // Smooth rotation with damping for better feel
            const rotationDamping = 0.5; // Damping factor for smoother rotation
            const smoothedDx = dx * rotationDamping;
            const smoothedDy = dy * rotationDamping;

            // Horizontal movement for camera rotation
            yaw.current -= smoothedDx * cameraSensitivity;
            if (mode === 'edit' && legacyEditMovement) {
                pitch.current -= smoothedDy * cameraSensitivity;
                pitch.current = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, pitch.current));
            } else {
                // In view mode, vertical movement moves camera forward/backward
                const direction = new THREE.Vector3();
                camera.getWorldDirection(direction);
                
                // Use vertical mouse movement (dy) to move forward/backward with smoothing
                const forwardSpeed = 0.02; // Adjust sensitivity for forward movement
                let forwardMovement = -smoothedDy * forwardSpeed;
                
                // Clamp movement to prevent excessive speed from tunneling through walls
                const maxMovementPerFrame = 0.5; // Maximum movement in one frame
                forwardMovement = Math.max(-maxMovementPerFrame, Math.min(maxMovementPerFrame, forwardMovement));
                
                // Calculate next position
                const nextPos = camera.position.clone().addScaledVector(direction, forwardMovement);
                
                // Use detectGroundHeight if available for proper ground level
                if (detectGroundHeight) {
                    const groundHeight = detectGroundHeight(nextPos);
                    const targetHeight = groundHeight + 1.7; // Camera height offset
                    const heightDiff = targetHeight - camera.position.y;
                    
                    // Check if height difference is climbable (prevent climbing onto tall objects)
                    if (heightDiff > MAX_CLIMBABLE_HEIGHT) {
                        nextPos.y = camera.position.y; // Too tall to climb, keep current height
                    } else {
                        // Gradually move towards target height, limited by MAX_HEIGHT_CHANGE per frame
                        if (Math.abs(heightDiff) <= MAX_HEIGHT_CHANGE) {
                            nextPos.y = targetHeight; // Small change, move directly to target
                        } else {
                            // Large change, move by MAX_HEIGHT_CHANGE towards target
                            const direction = Math.sign(heightDiff);
                            nextPos.y = camera.position.y + (direction * MAX_HEIGHT_CHANGE);
                        }
                    }
                } else {
                    nextPos.y = GROUND_LEVEL; // Keep camera at ground level in view mode
                }
                
                // Apply collision detection for view mode movement
                if (!tourMode) {
                    const safePos = moveWithCollisionDetection(camera.position, nextPos, wallBoxes, 0.5);
                    camera.position.copy(safePos);
                } else {
                    // In tour mode, allow free movement
                    camera.position.copy(nextPos);
                }
            }

            // Cancel target when user starts rotating camera (but not during tour mode)
            if (cameraTarget.current && !tourMode) {
                cameraTarget.current = null;
                cameraLookAtTarget.current = null;
                setIsAtImageTarget(false);

                // Sync yaw/pitch with current camera rotation to prevent snapping
                const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
                yaw.current = euler.y;
                if (mode === 'edit') {
                    pitch.current = euler.x;
                }
            }

            // Only call onCameraMovement if movement is not disabled (to allow rotation without hiding buttons)
            if (!disableMovement) {
                onCameraMovement?.();
            }

            // Hide info panels during camera rotation
            if (!tourMode) {
                onHideAnyInfoPanel?.();
            }
        };
        
        gl.domElement.addEventListener("pointerdown", handlePointerDown);
        gl.domElement.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", handlePointerUp);

        return () => {
            gl.domElement.removeEventListener("pointerdown", handlePointerDown);
            gl.domElement.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", handlePointerUp);
        };
    }, [gl, mode, tourMode, tourPlaying, onTourInterrupted, onCameraMovement]);

    // Helper function to check if user is typing in an input field
    const isUserTyping = () => {
        const activeElement = document.activeElement;
        if (!activeElement) return false;
        
        const tagName = activeElement.tagName.toLowerCase();
        const inputTypes = ['input', 'textarea', 'select', 'button'];
        const isContentEditable = activeElement.contentEditable === 'true';
        const isInputField = inputTypes.includes(tagName);
        
        // For input elements, also check if they're the type that accepts text input
        if (tagName === 'input') {
            const inputType = activeElement.type?.toLowerCase() || 'text';
            const textInputTypes = ['text', 'password', 'email', 'search', 'url', 'tel', 'number'];
            const isTextInput = textInputTypes.includes(inputType);
            if (!isTextInput) return false; // Skip for buttons, checkboxes, etc.
        }
        
        // Check if the element has a role that indicates text input
        const inputRoles = ['textbox', 'searchbox', 'combobox'];
        const hasInputRole = inputRoles.includes(activeElement.getAttribute('role'));
        
        // Also check if the element is within a modal, panel, or toolbox
        const isInUIElement = activeElement.closest('.toolbox') || 
                             activeElement.closest('.exhibition-info-panel') || 
                             activeElement.closest('.image-info-panel') || 
                             activeElement.closest('.modal') ||
                             activeElement.closest('.modal-overlay') ||
                             activeElement.closest('.panel') ||
                             activeElement.closest('[role="dialog"]') ||
                             activeElement.closest('[contenteditable="true"]');
        
        // Special check for DraggableAxisInput editing mode
        const isEditingAxisInput = activeElement.closest('.axis-input') && 
                                   (isInputField || isContentEditable);
        
        return isInputField || isContentEditable || hasInputRole || isInUIElement || isEditingAxisInput;
    };

    // Camera movement
    useEffect(() => {
        const handleKeyDown = (event) => {
    if (isUserTyping()) return;

    // Normalize arrow keys
    let code = event.code;
    if (code === "ArrowUp") code = "KeyW";
    if (code === "ArrowDown") code = "KeyS";
    if (code === "ArrowLeft") code = "KeyA";
    if (code === "ArrowRight") code = "KeyD";

    pressedKeys.current.add(code);

    // Interrupt tour
    if (tourMode && tourPlaying && onTourInterrupted &&
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight'].includes(code)) {
        onTourInterrupted();
    }

    // Hide top-right info button
    if (!tourMode && onCameraMovement &&
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight'].includes(code)) {
        onCameraMovement();
    }

    // Hide info panel popup (THIS IS THE IMPORTANT PART)
    if (!tourMode && onHideAnyInfoPanel &&
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight'].includes(code)) {
        onHideAnyInfoPanel();
    }

    // Cancel camera target
    if (cameraTarget.current && !tourMode) {
        cameraTarget.current = null;
        cameraLookAtTarget.current = null;
        setIsAtImageTarget(false);

        const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
        yaw.current = euler.y;
        pitch.current = euler.x;
    }
};

        const handleKeyUp = (event) => {
            // Prevent camera movement if user is typing in an input field
            if (isUserTyping()) {
                return;
            }
            
            let code = event.code;
            if (code === "ArrowUp") code = "KeyW";
            if (code === "ArrowDown") code = "KeyS";
            if (code === "ArrowLeft") code = "KeyA";
            if (code === "ArrowRight") code = "KeyD";

            pressedKeys.current.delete(code);
        };
    
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
    
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [tourMode, tourPlaying, onTourInterrupted, onCameraMovement, onHideAnyInfoPanel]);

    // Scroll wheel to zoom (move camera forward/backward)
    useEffect(() => {
        const handleWheel = (e) => {
            // Skip zoom when movement is disabled or user is typing
            if (disableMovement || isUserTyping()) return;
            
            // Interrupt tour mode if user scrolls
            if (tourMode && tourPlaying && onTourInterrupted) {
                onTourInterrupted();
            }
            
            // Hide info button if not in tour mode
            if (!tourMode && onCameraMovement) {
                onCameraMovement();
            }
            
            if (cameraTarget.current && !tourMode) {
                cameraTarget.current = null;
                cameraLookAtTarget.current = null;
                setIsAtImageTarget(false);

                const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
                yaw.current = euler.y;
                pitch.current = euler.x; 
            }
            e.preventDefault();
            // Get camera forward direction
            const direction = new THREE.Vector3();
            camera.getWorldDirection(direction);
            // Use device-specific zoom speed
            // const zoomSpeed = 0.6;
            // Calculate next position
            const nextPos = camera.position.clone().addScaledVector(direction, -e.deltaY * 0.01 * zoomSpeed);

            if (mode === 'view') {
                // Detect ground height at the new X,Z position with safety checks
                const groundHeight = detectGroundHeight(nextPos);
                
                // Ensure groundHeight is valid, fallback to GROUND_LEVEL if not
                const safeGroundHeight = (typeof groundHeight === 'number' && !isNaN(groundHeight)) 
                    ? groundHeight 
                    : GROUND_LEVEL;
                
                nextPos.y = safeGroundHeight + CAMERA_HEIGHT;
                
                // Use continuous collision detection to prevent tunneling
                if (tourMode) {
                    camera.position.copy(nextPos);
                } else {
                    const safePos = moveWithCollisionDetection(camera.position, nextPos, wallBoxes, 0.5);
                    // Ensure the safe position also maintains proper ground height with safety checks
                    const safePosGroundHeight = detectGroundHeight(safePos);
                    const safeSafePosGroundHeight = (typeof safePosGroundHeight === 'number' && !isNaN(safePosGroundHeight))
                        ? safePosGroundHeight 
                        : GROUND_LEVEL;
                    safePos.y = safeSafePosGroundHeight + CAMERA_HEIGHT;
                    camera.position.copy(safePos);
                }
            } else {
                // Edit mode
                if (legacyEditMovement) {
                    // Legacy mode: allow free vertical movement without collision
                    camera.position.copy(nextPos);
                } else {
                    // New edit mode: ground-locked with collision detection (same as view mode)
                    const groundHeight = detectGroundHeight(nextPos);
                    const safeGroundHeight = (typeof groundHeight === 'number' && !isNaN(groundHeight)) 
                        ? groundHeight 
                        : GROUND_LEVEL;
                    nextPos.y = safeGroundHeight + CAMERA_HEIGHT;
                    
                    const safePos = moveWithCollisionDetection(camera.position, nextPos, wallBoxes, 0.5);
                    const safePosGroundHeight = detectGroundHeight(safePos);
                    const safeSafePosGroundHeight = (typeof safePosGroundHeight === 'number' && !isNaN(safePosGroundHeight))
                        ? safePosGroundHeight 
                        : GROUND_LEVEL;
                    safePos.y = safeSafePosGroundHeight + CAMERA_HEIGHT;
                    camera.position.copy(safePos);
                }
            }
        };
        gl.domElement.addEventListener('wheel', handleWheel, { passive: false });
        return () => {
            gl.domElement.removeEventListener('wheel', handleWheel);
        };
    }, [gl, mode, wallBoxes, tourMode, tourPlaying, onTourInterrupted, onCameraMovement, disableMovement]);

    // When switching from edit to view mode, push camera out of wall if inside (skip during tour mode)
    useEffect(() => {
        if (prevMode.current === 'edit' && mode === 'view' && !tourMode) {
            let iterations = 0;
            const maxIterations = 30;

            do {
                let collidedObb = null;

                const camOBB = createCameraOBB(
                    camera.position.clone(),
                    0.4
                );

                // Kiểm tra collision OBB <-> OBB
                for (let [, wallOBB] of wallBoxes) {
                    if (wallOBB.intersectsOBB(camOBB)) {
                        collidedObb = wallOBB;
                        break;
                    }
                }

                if (!collidedObb) break;

                // Tính hướng đẩy camera ra khỏi tường
                const pushDir = camera.position
                    .clone()
                    .sub(collidedObb.center)
                    .setY(0)
                    .normalize();

                if (pushDir.lengthSq() === 0) {
                    pushDir.set(1, 0, 0); // tránh NaN
                }

                // Dịch camera ra ngoài
                const pushDist = collidedObb.halfSize.length() + 0.5;

                camera.position.copy(
                    collidedObb.center.clone().add(
                        pushDir.multiplyScalar(pushDist)
                    )
                );

                camera.position.y = GROUND_LEVEL;
                iterations++;

            } while (iterations < maxIterations);
        }

        prevMode.current = mode;
    }, [mode, wallBoxes, camera, GROUND_LEVEL, tourMode]);

    useFrame((_, delta) => {
        if (gizmoActive.current || disableMovement) return;

        let isMovingToTarget = false;

        if (mode === 'view' && cameraTarget.current && cameraLookAtTarget?.current) {
            isMovingToTarget = true;

            const target = cameraTarget.current;

            // Lerp position
            const nextPos = camera.position.clone().lerp(
                new THREE.Vector3(target.x, target.y, target.z),
                0.04
            );

            if (detectGroundHeight) {
                const gh = detectGroundHeight(nextPos);
                nextPos.y = gh + CAMERA_HEIGHT;
            }

            // Skip collision checking during tour mode or image teleportation
            if (!tourMode && !isTeleportingToImage?.current) {
                const safePos = moveWithCollisionDetection(camera.position, nextPos, wallBoxes, 0.5);
                if (safePos.equals(camera.position)) {
                    // Movement was blocked
                    cameraTarget.current = null;
                    cameraLookAtTarget.current = null;
                    setIsAtImageTarget(false);
                    targetBlockedRef.current = true;

                    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
                    yaw.current = euler.y;
                    pitch.current = 0;
                    return;
                }
                camera.position.copy(safePos);
            } else {
                camera.position.copy(nextPos);
            }

            // Lerp rotation (only y)
            const lookAtPos = cameraLookAtTarget.current;

            const flatTarget = lookAtPos.clone();
            flatTarget.y = camera.position.y;

            const desiredQuat = new THREE.Quaternion();
            const m = new THREE.Matrix4().lookAt(camera.position, flatTarget, new THREE.Vector3(0, 1, 0));
            desiredQuat.setFromRotationMatrix(m);

            camera.quaternion.slerp(desiredQuat, 0.05);

            // Update yaw/pitch continuously during slerp so cancellation uses current values
            const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
            yaw.current = euler.y;
            if (mode === 'edit' && legacyEditMovement) {
                pitch.current = euler.x;
            }

            // if near the target
            if (camera.position.distanceTo(new THREE.Vector3(target.x, target.y, target.z)) < 0.005
                && camera.quaternion.angleTo(desiredQuat) < 0.005) {

                camera.position.set(target.x, target.y, target.z);
                camera.quaternion.copy(desiredQuat);

                cameraTarget.current = null;
                cameraLookAtTarget.current = null;

                // Reset teleportation flag when movement is complete
                if (isTeleportingToImage?.current) {
                    isTeleportingToImage.current = false;
                }

                setIsAtImageTarget(true);
                lastTargetPos.current = camera.position.clone();
                lastTargetQuat.current = camera.quaternion.clone();

                const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
                yaw.current = euler.y;
            }
        } else {
            if (isAtImageTarget && lastTargetPos.current && lastTargetQuat.current) {
                const posDelta = camera.position.distanceTo(lastTargetPos.current);
                const quatDelta = camera.quaternion.angleTo(lastTargetQuat.current);
                if (posDelta > 0.01 || quatDelta > 0.01) setIsAtImageTarget(false);
            }

            if (mode === 'view' || (mode === 'edit' && !legacyEditMovement)) {
                // luôn giữ pitch = 0, yaw lấy từ current với smoothing
                const targetQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw.current, 0, 'YXZ'));
                camera.quaternion.slerp(targetQuaternion, 0.15); // Smooth rotation interpolation
            } else {
                // edit với legacy movement thì tự do yaw + pitch với smoothing
                const targetQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch.current, yaw.current, 0, 'YXZ'));
                camera.quaternion.slerp(targetQuaternion, 0.15); // Smooth rotation interpolation
            }

        }

        // Use device-specific movement speed
        const step = moveSpeed * delta;
        const direction = dirRef.current;
        const right = rightRef.current;
        camera.getWorldDirection(direction);
        right.crossVectors(direction, camera.up).normalize();

        camera.getWorldDirection(direction);
        right.crossVectors(direction, camera.up).normalize();

        if (mode === 'view' && !isMovingToTarget && !tourMode && !disableMovement && !isUserTyping()) {
            let nextPos = camera.position.clone();
            let moved = false;

            // Reset target movement
            targetMovement.current.set(0, 0, 0);

            // Keyboard movement - accumulate into target movement
            if (pressedKeys.current.has("KeyW")) { targetMovement.current.addScaledVector(direction, step); moved = true; }
            if (pressedKeys.current.has("KeyS")) { targetMovement.current.addScaledVector(direction, -step); moved = true; }
            if (pressedKeys.current.has("KeyA")) { targetMovement.current.addScaledVector(right, -step); moved = true; }
            if (pressedKeys.current.has("KeyD")) { targetMovement.current.addScaledVector(right, step); moved = true; }

            // Mobile movement (joystick input) - only when not dragging camera
            if (!isPointerDown.current && (mobileMove.current.x !== 0 || mobileMove.current.y !== 0)) {
                // Cancel camera target when joystick is used, just like keyboard
                if (cameraTarget.current) {
                    cameraTarget.current = null;
                    cameraLookAtTarget.current = null;
                    setIsAtImageTarget(false);
                    
                    // Sync yaw/pitch with current camera rotation to prevent snapping
                    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
                    yaw.current = euler.y;
                    pitch.current = euler.x;
                }
                targetMovement.current.addScaledVector(direction, mobileMove.current.y * step); // Forward/backward
                targetMovement.current.addScaledVector(right, mobileMove.current.x * step); // Left/right
                moved = true;
            }

            // Apply movement damping for smooth transitions
            const movementDamping = 0.2; // Damping factor for smoother movement
            currentMovement.current.lerp(targetMovement.current, movementDamping);
            
            // Apply the damped movement
            if (moved || currentMovement.current.length() > 0.001) {
                nextPos.add(currentMovement.current);
                moved = true;
            }

            if (moved) {
                targetBlockedRef.current = false;
            }

            // Update target ground height from raycast
            if (detectGroundHeight) {
                const detectedGroundHeight = detectGroundHeight(nextPos);
                
                // Ensure we have a valid ground height
                const safeGroundHeight = (typeof detectedGroundHeight === 'number' && !isNaN(detectedGroundHeight) && detectedGroundHeight > -10) 
                    ? detectedGroundHeight 
                    : targetGroundHeight.current; // Keep current target if detection fails
                
                // Calculate movement speed to determine how quickly to update target height
                const movementSpeed = currentMovement.current.length();
                const isMovingFast = movementSpeed > 2.0;
                
                // Update target ground height with adaptive speed
                const heightUpdateSpeed = isMovingFast ? FAST_HEIGHT_LERP_SPEED : HEIGHT_LERP_SPEED;
                const targetHeightDiff = safeGroundHeight - targetGroundHeight.current;
                
                // Check if height difference is climbable for target updates
                if (Math.abs(targetHeightDiff) <= MAX_CLIMBABLE_HEIGHT) {
                    // Smoothly update target height
                    const maxTargetChange = heightUpdateSpeed * delta * 0.8; // More conservative target tracking
                    if (Math.abs(targetHeightDiff) <= maxTargetChange) {
                        targetGroundHeight.current = safeGroundHeight;
                    } else {
                        const lerpFactor = Math.min(maxTargetChange / Math.abs(targetHeightDiff), 0.6);
                        targetGroundHeight.current += targetHeightDiff * lerpFactor;
                    }
                }
                
                // Initialize height on first run
                if (!isHeightInitialized.current) {
                    targetGroundHeight.current = safeGroundHeight;
                    nextPos.y = safeGroundHeight + CAMERA_HEIGHT;
                    isHeightInitialized.current = true;
                } else {
                    // Smooth lerp camera height towards target
                    const targetCameraHeight = targetGroundHeight.current + CAMERA_HEIGHT;
                    const cameraHeightDiff = targetCameraHeight - camera.position.y;
                    
                    // Smooth camera height interpolation
                    const cameraLerpSpeed = isMovingFast ? HEIGHT_LERP_SPEED * 1.1 : HEIGHT_LERP_SPEED * 0.7;
                    const maxCameraHeightChange = cameraLerpSpeed * delta;
                    
                    if (Math.abs(cameraHeightDiff) <= maxCameraHeightChange) {
                        nextPos.y = targetCameraHeight;
                    } else {
                        const cameraLerpFactor = Math.min(maxCameraHeightChange / Math.abs(cameraHeightDiff), 0.4);
                        nextPos.y = camera.position.y + (cameraHeightDiff * cameraLerpFactor);
                    }
                }
            } else {
                // Fallback: maintain current height or use ground level
                if (!isHeightInitialized.current) {
                    targetGroundHeight.current = GROUND_LEVEL - CAMERA_HEIGHT;
                    nextPos.y = GROUND_LEVEL;
                    isHeightInitialized.current = true;
                } else {
                    nextPos.y = Math.max(camera.position.y, GROUND_LEVEL);
                }
            }

            // Skip collision during tour mode
            if (tourMode) {
                camera.position.copy(nextPos);
            } else {
                const safePos = moveWithCollisionDetection(camera.position, nextPos, wallBoxes, 0.5);
                camera.position.copy(safePos);
            }
        } else if (mode !== 'view' && legacyEditMovement && !tourMode && !disableMovement && !isUserTyping()) {
            let moved = false;
            
            // Reset target movement for edit mode
            targetEditMovement.current.set(0, 0, 0);

            // Keyboard movement - accumulate into target movement (legacy flying mode)
            if (pressedKeys.current.has("KeyW")) { targetEditMovement.current.addScaledVector(direction, step); moved = true; }
            if (pressedKeys.current.has("KeyS")) { targetEditMovement.current.addScaledVector(direction, -step); moved = true; }
            if (pressedKeys.current.has("KeyA")) { targetEditMovement.current.addScaledVector(right, -step); moved = true; }
            if (pressedKeys.current.has("KeyD")) { targetEditMovement.current.addScaledVector(right, step); moved = true; }
            if (pressedKeys.current.has("Space")) { targetEditMovement.current.y += step; moved = true; }
            if (pressedKeys.current.has("ShiftLeft") || pressedKeys.current.has("ShiftRight")) { 
                targetEditMovement.current.y -= step; moved = true; 
            }

            // Mobile movement (joystick input) - only when not dragging camera
            if (!isPointerDown.current && (mobileMove.current.x !== 0 || mobileMove.current.y !== 0)) {
                // Cancel camera target when joystick is used, just like keyboard
                if (cameraTarget.current) {
                    cameraTarget.current = null;
                    cameraLookAtTarget.current = null;
                    setIsAtImageTarget(false);
                    
                    // Sync yaw/pitch with current camera rotation to prevent snapping
                    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
                    yaw.current = euler.y;
                    pitch.current = euler.x;
                }
                targetEditMovement.current.addScaledVector(direction, mobileMove.current.y * step); // Forward/backward
                targetEditMovement.current.addScaledVector(right, mobileMove.current.x * step); // Left/right
                moved = true;
            }

            // Apply movement damping for smooth transitions in edit mode
            const editMovementDamping = 0.2; // Damping factor for smoother movement
            currentEditMovement.current.lerp(targetEditMovement.current, editMovementDamping);
            
            // Apply the damped movement (legacy flying mode - no collision)
            if (moved || currentEditMovement.current.length() > 0.001) {
                camera.position.add(currentEditMovement.current);
            }

            if (moved) {
                targetBlockedRef.current = false;
            }
        } else if (mode === 'edit' && !legacyEditMovement && !isMovingToTarget && !tourMode && !disableMovement && !isUserTyping()) {
            // New edit mode behavior: ground-locked with collision detection (same as view mode)
            let nextPos = camera.position.clone();
            let moved = false;

            // Reset target movement
            targetMovement.current.set(0, 0, 0);

            // Keyboard movement - accumulate into target movement (no flying)
            if (pressedKeys.current.has("KeyW")) { targetMovement.current.addScaledVector(direction, step); moved = true; }
            if (pressedKeys.current.has("KeyS")) { targetMovement.current.addScaledVector(direction, -step); moved = true; }
            if (pressedKeys.current.has("KeyA")) { targetMovement.current.addScaledVector(right, -step); moved = true; }
            if (pressedKeys.current.has("KeyD")) { targetMovement.current.addScaledVector(right, step); moved = true; }

            // Mobile movement (joystick input) - only when not dragging camera
            if (!isPointerDown.current && (mobileMove.current.x !== 0 || mobileMove.current.y !== 0)) {
                // Cancel camera target when joystick is used, just like keyboard
                if (cameraTarget.current) {
                    cameraTarget.current = null;
                    cameraLookAtTarget.current = null;
                    setIsAtImageTarget(false);
                    
                    // Sync yaw/pitch with current camera rotation to prevent snapping
                    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
                    yaw.current = euler.y;
                    pitch.current = euler.x;
                }
                targetMovement.current.addScaledVector(direction, mobileMove.current.y * step); // Forward/backward
                targetMovement.current.addScaledVector(right, mobileMove.current.x * step); // Left/right
                moved = true;
            }

            // Apply movement damping for smooth transitions
            const movementDamping = 0.2; // Damping factor for smoother movement
            currentMovement.current.lerp(targetMovement.current, movementDamping);
            
            // Apply the damped movement
            if (moved || currentMovement.current.length() > 0.001) {
                nextPos.add(currentMovement.current);
                moved = true;
            }

            if (moved) {
                targetBlockedRef.current = false;
            }

            // Update target ground height from raycast (same as view mode)
            if (detectGroundHeight) {
                const detectedGroundHeight = detectGroundHeight(nextPos);
                
                // Ensure we have a valid ground height
                const safeGroundHeight = (typeof detectedGroundHeight === 'number' && !isNaN(detectedGroundHeight) && detectedGroundHeight > -10) 
                    ? detectedGroundHeight 
                    : targetGroundHeight.current; // Keep current target if detection fails
                
                // Calculate movement speed to determine how quickly to update target height
                const movementSpeed = currentMovement.current.length();
                const isMovingFast = movementSpeed > 2.0;
                
                // Update target ground height with adaptive speed
                const heightUpdateSpeed = isMovingFast ? FAST_HEIGHT_LERP_SPEED : HEIGHT_LERP_SPEED;
                const targetHeightDiff = safeGroundHeight - targetGroundHeight.current;
                
                // Check if height difference is climbable for target updates
                if (Math.abs(targetHeightDiff) <= MAX_CLIMBABLE_HEIGHT) {
                    // Smoothly update target height
                    const maxTargetChange = heightUpdateSpeed * delta * 0.8; // More conservative target tracking
                    if (Math.abs(targetHeightDiff) <= maxTargetChange) {
                        targetGroundHeight.current = safeGroundHeight;
                    } else {
                        const lerpFactor = Math.min(maxTargetChange / Math.abs(targetHeightDiff), 0.6);
                        targetGroundHeight.current += targetHeightDiff * lerpFactor;
                    }
                }
                
                // Initialize height on first run
                if (!isHeightInitialized.current) {
                    targetGroundHeight.current = safeGroundHeight;
                    nextPos.y = safeGroundHeight + CAMERA_HEIGHT;
                    isHeightInitialized.current = true;
                } else {
                    // Smooth lerp camera height towards target
                    const targetCameraHeight = targetGroundHeight.current + CAMERA_HEIGHT;
                    const cameraHeightDiff = targetCameraHeight - camera.position.y;
                    
                    // Smooth camera height interpolation
                    const cameraLerpSpeed = isMovingFast ? HEIGHT_LERP_SPEED * 1.1 : HEIGHT_LERP_SPEED * 0.7;
                    const maxCameraHeightChange = cameraLerpSpeed * delta;
                    
                    if (Math.abs(cameraHeightDiff) <= maxCameraHeightChange) {
                        nextPos.y = targetCameraHeight;
                    } else {
                        const cameraLerpFactor = Math.min(maxCameraHeightChange / Math.abs(cameraHeightDiff), 0.4);
                        nextPos.y = camera.position.y + (cameraHeightDiff * cameraLerpFactor);
                    }
                }
            } else {
                // Fallback: maintain current height or use ground level
                if (!isHeightInitialized.current) {
                    targetGroundHeight.current = GROUND_LEVEL - CAMERA_HEIGHT;
                    nextPos.y = GROUND_LEVEL;
                    isHeightInitialized.current = true;
                } else {
                    nextPos.y = Math.max(camera.position.y, GROUND_LEVEL);
                }
            }

            // Apply collision detection (same as view mode)
            const safePos = moveWithCollisionDetection(camera.position, nextPos, wallBoxes, 0.5);
            camera.position.copy(safePos);
        }

        // In view mode, continuously update camera height with smooth interpolation
        if (mode === 'view' && !isMovingToTarget && !isTeleportingToImage?.current) {
            if (detectGroundHeight) {
                const detectedGroundHeight = detectGroundHeight(camera.position);
                
                // Ensure we have a valid ground height
                const safeGroundHeight = (typeof detectedGroundHeight === 'number' && !isNaN(detectedGroundHeight) && detectedGroundHeight > -10) 
                    ? detectedGroundHeight 
                    : targetGroundHeight.current; // Keep current target if detection fails
                
                // Calculate movement speed to determine lerp rates
                const totalMovement = currentMovement.current ? currentMovement.current.length() : 0;
                const isMovingFast = totalMovement > 2.0 || isMovingToTarget;
                
                // Update target ground height with adaptive speed
                const heightUpdateSpeed = isMovingFast ? FAST_HEIGHT_LERP_SPEED : HEIGHT_LERP_SPEED;
                const targetHeightDiff = safeGroundHeight - targetGroundHeight.current;
                
                // Check if height difference is climbable for target updates
                if (Math.abs(targetHeightDiff) <= MAX_CLIMBABLE_HEIGHT) {
                    // Smoothly update target height - more conservative tracking
                    const maxTargetChange = heightUpdateSpeed * delta * 0.6;
                    if (Math.abs(targetHeightDiff) <= maxTargetChange) {
                        targetGroundHeight.current = safeGroundHeight;
                    } else {
                        const lerpFactor = Math.min(maxTargetChange / Math.abs(targetHeightDiff), 0.5);
                        targetGroundHeight.current += targetHeightDiff * lerpFactor;
                    }
                }
                
                // Initialize height on first run
                if (!isHeightInitialized.current) {
                    targetGroundHeight.current = safeGroundHeight;
                    camera.position.y = safeGroundHeight + CAMERA_HEIGHT;
                    isHeightInitialized.current = true;
                } else {
                    // Smooth lerp camera height towards target
                    const targetCameraHeight = targetGroundHeight.current + CAMERA_HEIGHT;
                    const cameraHeightDiff = targetCameraHeight - camera.position.y;
                    
                    // Smooth camera height interpolation - gentle and conservative
                    const cameraLerpSpeed = isMovingFast ? HEIGHT_LERP_SPEED * 0.9 : HEIGHT_LERP_SPEED * 0.6;
                    const maxCameraHeightChange = cameraLerpSpeed * delta;
                    
                    if (Math.abs(cameraHeightDiff) <= maxCameraHeightChange) {
                        camera.position.y = targetCameraHeight;
                    } else {
                        const cameraLerpFactor = Math.min(maxCameraHeightChange / Math.abs(cameraHeightDiff), 0.3);
                        camera.position.y += cameraHeightDiff * cameraLerpFactor;
                    }
                }
            } else {
                // Fallback: maintain current height or use ground level
                if (!isHeightInitialized.current) {
                    targetGroundHeight.current = GROUND_LEVEL - CAMERA_HEIGHT;
                    camera.position.y = GROUND_LEVEL;
                    isHeightInitialized.current = true;
                } else {
                    camera.position.y = Math.max(camera.position.y, GROUND_LEVEL);
                }
            }
        }
    });

    function createCameraOBB(pos, halfSize = 0.4) {
        const camOBB = new OBB();

        camOBB.center.copy(pos);
        camOBB.halfSize.set(halfSize, CAMERA_HEIGHT / 2, halfSize);

        // Camera luôn thẳng đứng → rotation = identity
        camOBB.rotation.set(
            1, 0, 0,
            0, 1, 0,
            0, 0, 1
        );

        return camOBB;
    }

    function collidesWithWalls(pos, wallBoxes, halfSize = 0.4) {
        const camOBB = createCameraOBB(pos, halfSize);

        for (let [, wallOBB] of wallBoxes) {
            if (wallOBB.intersectsOBB(camOBB)) {
                return true;
            }
        }
        return false;
    }

    // Continuous collision detection with wall sliding and swept collision
    function moveWithCollisionDetection(currentPos, targetPos, wallBoxes, halfSize = 0.5) {
        const movement = targetPos.clone().sub(currentPos);
        const distance = movement.length();
        
        // If movement is very small, just check the target position
        if (distance < 0.01) {
            return collidesWithWalls(targetPos, wallBoxes, halfSize) ? currentPos : targetPos;
        }

        // Maximum safe step size to prevent tunneling through walls
        const maxStepSize = 0.3; // Smaller than typical wall thickness
        
        // If movement is large, use swept collision detection
        if (distance > maxStepSize) {
            const numSteps = Math.ceil(distance / maxStepSize);
            const stepVector = movement.clone().divideScalar(numSteps);
            let currentStepPos = currentPos.clone();
            
            // Step through the movement path
            for (let i = 0; i < numSteps; i++) {
                const nextStepPos = currentStepPos.clone().add(stepVector);
                
                // Check collision at this step
                if (collidesWithWalls(nextStepPos, wallBoxes, halfSize)) {
                    // Hit a wall, try sliding
                    const slidResult = trySliding(currentStepPos, nextStepPos, wallBoxes, halfSize);
                    if (slidResult.equals(currentStepPos)) {
                        // Can't move further, stop here
                        return currentStepPos;
                    }
                    currentStepPos = slidResult;
                } else {
                    // Safe to move to this position
                    currentStepPos = nextStepPos;
                }
            }
            
            return currentStepPos;
        }
        
        // For smaller movements, use the original logic
        if (!collidesWithWalls(targetPos, wallBoxes, halfSize)) {
            return targetPos;
        }
        
        // Try sliding along walls
        return trySliding(currentPos, targetPos, wallBoxes, halfSize);
    }

    // Helper function to handle wall sliding
    function trySliding(currentPos, targetPos, wallBoxes, halfSize) {
        const resultPos = currentPos.clone();
        
        // Try X movement
        const xOnlyPos = currentPos.clone();
        xOnlyPos.x = targetPos.x;
        if (!collidesWithWalls(xOnlyPos, wallBoxes, halfSize)) {
            resultPos.x = targetPos.x;
        }
        
        // Try Z movement
        const zOnlyPos = currentPos.clone();
        zOnlyPos.z = targetPos.z;
        if (!collidesWithWalls(zOnlyPos, wallBoxes, halfSize)) {
            resultPos.z = targetPos.z;
        }
        
        // If we can move on both axes independently, check the combined result
        if (resultPos.x !== currentPos.x && resultPos.z !== currentPos.z) {
            // Check if the combined position is valid
            if (collidesWithWalls(resultPos, wallBoxes, halfSize)) {
                // If combined is blocked, prefer the axis with larger movement
                const xDist = Math.abs(targetPos.x - currentPos.x);
                const zDist = Math.abs(targetPos.z - currentPos.z);
                
                if (xDist > zDist) {
                    resultPos.z = currentPos.z;
                } else {
                    resultPos.x = currentPos.x;
                }
            }
        }
        
        return resultPos;
    }
};