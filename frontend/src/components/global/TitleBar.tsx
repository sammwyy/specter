import { useState, useEffect } from 'react';
import {
    WindowIsMaximised,
    WindowMinimise,
    WindowMaximise,
    WindowUnmaximise,
    Quit
} from '@/wails/runtime/runtime';

export default function TitleBar() {
    const [isMaximized, setIsMaximized] = useState(false);

    useEffect(() => {
        const checkMaximized = async () => {
            try {
                const maximized = await WindowIsMaximised();
                setIsMaximized(maximized);
            } catch (error) {
                console.error('Error checking window state:', error);
            }
        };

        checkMaximized();
    }, []);

    const handleMinimize = async () => {
        try {
            WindowMinimise();
        } catch (error) {
            console.error('Error minimizing window:', error);
        }
    };

    const handleMaximize = async () => {
        try {
            if (isMaximized) {
                WindowUnmaximise();
                setIsMaximized(false);
            } else {
                WindowMaximise();
                setIsMaximized(true);
            }
        } catch (error) {
            console.error('Error toggling window state:', error);
        }
    };

    return (
        <div
            className="h-8 select-none flex items-center justify-between bg-background border-b border-border"
        >
            {/* App Title - Draggable region */}
            <div
                className="flex-1 flex items-center px-3 h-full cursor-default"
                style={{ "--wails-draggable": "drag" } as React.CSSProperties}
            >
                <span className="text-sm text-foreground font-medium">
                    Specter
                </span>
            </div>

            {/* Window Controls - Non-draggable */}
            <div className="flex items-center h-full">
                {/* Minimize Button */}
                <button
                    onClick={handleMinimize}
                    className="h-full w-[46px] flex items-center justify-center hover:bg-accent transition-colors duration-150 group"
                    aria-label="Minimize"
                >
                    <svg
                        width="10"
                        height="1"
                        viewBox="0 0 10 1"
                        className="text-foreground"
                    >
                        <rect width="10" height="1" fill="currentColor" />
                    </svg>
                </button>

                {/* Maximize/Restore Button */}
                <button
                    onClick={handleMaximize}
                    className="h-full w-[46px] flex items-center justify-center hover:bg-accent transition-colors duration-150 group"
                    aria-label={isMaximized ? "Restore" : "Maximize"}
                >
                    {isMaximized ? (
                        // Restore icon (overlapping squares)
                        <svg
                            width="10"
                            height="10"
                            viewBox="0 0 10 10"
                            className="text-foreground"
                        >
                            <path
                                d="M 2.5 2.5 L 2.5 0 L 10 0 L 10 7.5 L 7.5 7.5 L 7.5 2.5 L 2.5 2.5 Z M 0 2.5 L 7.5 2.5 L 7.5 10 L 0 10 L 0 2.5 Z"
                                fill="currentColor"
                                strokeWidth="0.5"
                            />
                        </svg>
                    ) : (
                        // Maximize icon (single square)
                        <svg
                            width="10"
                            height="10"
                            viewBox="0 0 10 10"
                            className="text-foreground"
                        >
                            <rect
                                width="10"
                                height="10"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1"
                            />
                        </svg>
                    )}
                </button>

                {/* Close Button */}
                <button
                    onClick={() => { try { Quit() } catch (error) { console.error('Error closing window:', error); } }}
                    className="h-full w-[46px] flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground transition-colors duration-150 group"
                    aria-label="Close"
                >
                    <svg
                        width="10"
                        height="10"
                        viewBox="0 0 10 10"
                        className="text-foreground group-hover:text-destructive-foreground"
                    >
                        <path
                            d="M 0 0 L 10 10 M 10 0 L 0 10"
                            stroke="currentColor"
                            strokeWidth="1"
                        />
                    </svg>
                </button>
            </div>
        </div>
    );
}