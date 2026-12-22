import React, { useEffect, useRef } from 'react';
import {
  HostelDeskScene,
  RoomPropAction,
  RoomSceneState,
} from '../three/deskScene';

interface Room3DCanvasProps {
  sceneState: RoomSceneState;
  onPropClick?: (action: RoomPropAction) => void;
  className?: string;
}

/**
 * Isolated React host mounting the Three.js Hostel Room 203 scene once.
 * State updates flow through a mutable ref without tearing down the WebGL context.
 */
export const Room3DCanvas: React.FC<Room3DCanvasProps> = ({
  sceneState,
  onPropClick,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HostelDeskScene | null>(null);
  const onPropClickRef = useRef(onPropClick);
  onPropClickRef.current = onPropClick;

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let instance: HostelDeskScene | null = null;
    try {
      instance = new HostelDeskScene(el, sceneState, (action) => {
        onPropClickRef.current?.(action);
      });
      sceneRef.current = instance;
    } catch {
      // Graceful fallback if WebGL is completely unavailable
      sceneRef.current = null;
    }

    return () => {
      instance?.dispose();
      sceneRef.current = null;
    };
    // Mount WebGL context strictly once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.updateState(sceneState);
  }, [sceneState]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className={`fixed inset-0 z-0 h-full w-full overflow-hidden ${className}`}
    />
  );
};
