import { useState, useRef, useCallback, memo } from "react";
import { useGesture } from "@use-gesture/react";

interface RectInterface {
    bounds: { right: number; bottom: number };
    height: number;
    width: number;
    position: { x: number; y: number };
    onDrag: (dx: number, dy: number) => void;
}

// Memo Rect for performance
const Rect = memo(({ height, width, position, onDrag }: RectInterface) => {
    // Ref to fix draggable window bag
    const rectRef = useRef<HTMLDivElement>(null);
    const bind = useGesture({
        // Get deltas and pass to onDrag
        onDrag: ({ delta: [dx, dy] }) => onDrag(dx, dy),
    });

    // Color selection
    const [colorMenuOpen, setColorMenuOpen] = useState<boolean>(false);
    const [currentColor, setCurrentColor] = useState<string>("#FF6B6B");

    return (
        <div
            /* destructure bind fns into the element */ 
            {...bind()}
            ref={rectRef}
            className="rect"
            style={{
                height,
                width,
                position: "absolute",
                left: position.x,
                top: position.y,
                cursor: "grab",
                backgroundColor: currentColor,
                // Turn off scrolling for the phone
                touchAction: "none",
            }}
        >
            {/* COLOR MENU */}
             { colorMenuOpen && (
                // Prevent the drag propagation
                <div className="color-menu" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
                    {/* Controlled select */}
                    <select name="rect_color" value={currentColor} onChange={(e) => {
                        e.stopPropagation();
                        setColorMenuOpen((prev) => !prev);
                        setCurrentColor(e.target.value);
                    }}>
                        <option value="#FF6B6B">Coral Pink</option>
                        <option value="#4ECDC4">Mint Green</option>
                        <option value="#FFE66D">Sunshine Yellow</option>
                        <option value="#9B59B6">Lavender</option>
                        <option value="#FF9F4A">Peach</option>
                    </select>
                </div>
            )}

            {/* MENU BUTTON */}
            <button onClick={(e) => {
                e.stopPropagation();
                setColorMenuOpen((prev) => !prev);
            }}>
                <span>color</span>
            </button>
        </div>
    );
});

// Constants
const BOUNDS = { right: 800, bottom: 800 };
const RECT_HEIGHT = 50;
const RECT_WIDTH = 50;

// Ensure the boundaries are respected
const clamp = (val: number, min: number, max: number) =>
    Math.max(min, Math.min(max, val));

const clampPos = (x: number, y: number) => ({
    x: clamp(x, 0, BOUNDS.right - RECT_WIDTH),
    y: clamp(y, 0, BOUNDS.bottom - RECT_HEIGHT),
});

const Rects = () => {
    // State for rerenders
    const [rectPos1, setRectPos1] = useState({ x: 30, y: 30 });
    const [rectPos2, setRectPos2] = useState({ x: 100, y: 100 });

    // True if rects are colliding
    const stuck = useRef(false);

    // Refs for the surrent position
    const pos1Ref = useRef(rectPos1);
    const pos2Ref = useRef(rectPos2);

    // Set both ref and state poositions
    const setPos1 = useCallback((pos: { x: number; y: number }) => {
        pos1Ref.current = pos;
        setRectPos1(pos);
    }, []);

    const setPos2 = useCallback((pos: { x: number; y: number }) => {
        pos2Ref.current = pos;
        setRectPos2(pos);
    }, []);

    // Check for collisions
    const isColliding = (a: { x: number; y: number }, b: { x: number; y: number }) => {
        return (
            a.x < b.x + RECT_WIDTH &&
            a.x + RECT_WIDTH > b.x &&
            a.y < b.y + RECT_HEIGHT &&
            a.y + RECT_HEIGHT > b.y
        );
    };

    const handleDrag1 = useCallback((dx: number, dy: number) => {
        const current = pos1Ref.current;
        // Check boundries
        const desiredRect1 = clampPos(current.x + dx, current.y + dy);
        
        // Calculate how much rect1 wants to move
        const deltaMove = {
            x: desiredRect1.x - current.x,
            y: desiredRect1.y - current.y
        };
        
        // Try to move rect2 by the same amount
        const desiredRect2 = {
            x: pos2Ref.current.x + deltaMove.x,
            y: pos2Ref.current.y + deltaMove.y
        };
        const actualRect2 = clampPos(desiredRect2.x, desiredRect2.y);
        
        // Calculate how much rect2 actually moved
        const actualDeltaMove = {
            x: actualRect2.x - pos2Ref.current.x,
            y: actualRect2.y - pos2Ref.current.y
        };
        
        // Move Rect1 by the same amount Rect2 moved
        const actualRect1 = clampPos(
            pos1Ref.current.x + actualDeltaMove.x,
            pos1Ref.current.y + actualDeltaMove.y
        );
        
        // Check if rects are stuck
        const willCollide = isColliding(actualRect1, actualRect2);
        
        if (willCollide) {
            // Stuck together, move both
            stuck.current = true;
            setPos1(actualRect1);
            setPos2(actualRect2);
        } else if (!stuck.current && isColliding(desiredRect1, pos2Ref.current)) {
            // About to touch, enter stuck state but don't move yet
            stuck.current = true;
        } else {
            // No collision, move freely
            setPos1(desiredRect1);
        }
    }, []);

    const handleDrag2 = useCallback((dx: number, dy: number) => {
        const current = pos2Ref.current;
        // Check boundries
        const desiredRect2 = clampPos(current.x + dx, current.y + dy);
        
        // Calculate how much rect2 wants to move
        const deltaMove = {
            x: desiredRect2.x - current.x,
            y: desiredRect2.y - current.y
        };
        
        // Try to move rect1 by the same amount
        const desiredRect1 = {
            x: pos1Ref.current.x + deltaMove.x,
            y: pos1Ref.current.y + deltaMove.y
        };
        const actualRect1 = clampPos(desiredRect1.x, desiredRect1.y);
        
        // Calculate how much rect1 actually moved
        const actualDeltaMove = {
            x: actualRect1.x - pos1Ref.current.x,
            y: actualRect1.y - pos1Ref.current.y
        };
        
        // Move Rect2 by the same amount Rect1 moved
        const actualRect2 = clampPos(
            pos2Ref.current.x + actualDeltaMove.x,
            pos2Ref.current.y + actualDeltaMove.y
        );
        
        // Check if rects are stuck
        const willCollide = isColliding(actualRect1, actualRect2);
        
        if (willCollide) {
            // Stuck together, move both
            stuck.current = true;
            setPos1(actualRect1);
            setPos2(actualRect2);
        } else if (!stuck.current && isColliding(desiredRect2, pos1Ref.current)) {
            // About to touch, enter stuck state but don't move yet
            stuck.current = true;
        } else {
            // Collision, move freely
            setPos2(desiredRect2);
        }
    }, []);

    // Reset pos with retries if rects collide
    const animationRef = useRef<number | null>(null); // prevent animationFrames from stacking up

    const resetRects = () => {
        // Remove old animationFrame
        if (animationRef.current !== null) {
            cancelAnimationFrame(animationRef.current);
        }

        // Get the vals so that rects don't collide
        let x1, y1, x2, y2;
        while (true) {
            x1 = Math.random() * (BOUNDS.right - RECT_WIDTH);
            y1 = Math.random() * (BOUNDS.bottom - RECT_HEIGHT);
            x2 = Math.random() * (BOUNDS.right - RECT_WIDTH);
            y2 = Math.random() * (BOUNDS.bottom - RECT_HEIGHT);
            if (!isColliding({ x: x1, y: y1 }, { x: x2, y: y2 })) break;
        }

        stuck.current = false;
        const target1 = { x: x1, y: y1 };
        const target2 = { x: x2, y: y2 };
        const speed = 4; // speed of animation

        // 
        const nudge = (current: number, target: number) => {
            const delta = target - current; // get the amount of movement
            // if the rect is close move directly to the position
            // Prevents NAN
            if (Math.abs(delta) < 4) {
                return target;
            }
            // if the move is to right/down
            if (delta > 0) {
                return current + Math.min(speed, delta);
            }
            // if the move is to left/top
            if (delta < 0) {
                return current - Math.min(speed, -delta);
            }
        };

        const step = () => {
            // Current positions of rects
            const p1 = pos1Ref.current;
            const p2 = pos2Ref.current;

            // Check if both rects are in the 'target' pos
            const done1 = Math.abs(target1.x - p1.x) < 1 && Math.abs(target1.y - p1.y) < 1;
            const done2 = Math.abs(target2.x - p2.x) < 1 && Math.abs(target2.y - p2.y) < 1;

            if (done1 && done2) {
                // Finally set the pos directly
                setPos1(target1);
                setPos2(target2);
                animationRef.current = null;
                return;
            }

            // Start moving until done
            if (!done1) {
                // @ts-ignore
                setPos1({ x: nudge(p1.x, target1.x), y: nudge(p1.y, target1.y) });
            }
            if (!done2) {
                // @ts-ignore
                setPos2({ x: nudge(p2.x, target2.x), y: nudge(p2.y, target2.y) });
            }

            // recursion
            animationRef.current = requestAnimationFrame(step);
        };

        animationRef.current = requestAnimationFrame(step);
    };

    return (
        <section className="rects">
            {/* RESET BUTTON */}
            <button onClick={resetRects}>reset the rects</button>

            {/* RECTS AREA */}
            <div
                className="boundary"
                style={{ width: BOUNDS.right, height: BOUNDS.bottom, position: "relative" }}
            >
                <Rect bounds={BOUNDS} height={RECT_HEIGHT} width={RECT_WIDTH} position={rectPos1} onDrag={handleDrag1} />
                <Rect bounds={BOUNDS} height={RECT_HEIGHT} width={RECT_WIDTH} position={rectPos2} onDrag={handleDrag2} />
            </div>
        </section>
    );
};

export default Rects;