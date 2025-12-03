import React, { useState, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Loader } from '@react-three/drei';
import Lens3D from './components/Lens3D';
import SceneController from './components/SceneController';
import UIControls from './components/UIControls';
import AIChat from './components/AIChat';
import CameraBackground from './components/CameraBackground';
import { LensConfig, LensShape, CoatingType, MaterialIndex, SceneEnvironment, FrameType } from './types';

const App: React.FC = () => {
  const [config, setConfig] = useState<LensConfig>({
    shape: LensShape.ROUND,
    coating: CoatingType.ANTI_REFLECTIVE,
    index: MaterialIndex.ORGANIC_1_50,
    sphere: -4.00,
    cylinder: -0.75,
    axis: 180,
    eyesize: 50,    // Default 50mm width
    lensHeight: 38, // Default 38mm height
    dbl: 20,        // Default 20mm bridge
    patientPD: 64,  // Default 64mm PD
    frameType: FrameType.FULL_RIM
  });

  const [sceneEnv, setSceneEnv] = useState<SceneEnvironment>(SceneEnvironment.STUDIO);
  const [isARMode, setIsARMode] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // In AR mode, we want the background transparent so the video element shows through
  const canvasBackground = isARMode ? 'transparent' : undefined;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black font-sans">
      
      {/* Background Layer: Either standard CSS color handled by SceneController or Video for AR */}
      {isARMode && <CameraBackground />}

      {/* 3D Scene Layer */}
      <div className="absolute inset-0 z-1">
        <Canvas shadows dpr={[1, 2]} gl={{ preserveDrawingBuffer: true, alpha: true }} style={{ background: canvasBackground }}>
          <Suspense fallback={null}>
            <PerspectiveCamera makeDefault position={[0, 0, 10]} fov={40} />
            
            <SceneController environment={sceneEnv}>
              {/* Center the lens */}
              <group rotation={isARMode ? [0, 0, 0] : [0, 0, 0]}> 
                <Lens3D config={config} showCrossSection={!isARMode} />
              </group>
            </SceneController>
            
            {/* Controls are limited in AR mode to prevent moving the lens out of view easily */}
            <OrbitControls 
              enablePan={true} 
              enableZoom={true} 
              minDistance={3} 
              maxDistance={20}
              autoRotate={!isARMode}
              autoRotateSpeed={0.5}
            />
          </Suspense>
        </Canvas>
        <Loader />
      </div>

      {/* UI Overlay Layer */}
      <UIControls 
        config={config} 
        setConfig={setConfig} 
        scene={sceneEnv} 
        setScene={setSceneEnv}
        toggleAR={() => setIsARMode(!isARMode)}
        isAR={isARMode}
        onChatOpen={() => setIsChatOpen(true)}
      />

      {/* AI Chat Drawer */}
      <AIChat 
        isOpen={isChatOpen} 
        onClose={() => setIsChatOpen(false)} 
        currentConfig={config} 
      />
    </div>
  );
};

export default App;