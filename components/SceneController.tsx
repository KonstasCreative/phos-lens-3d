import React from 'react';
import { Environment, Stage } from '@react-three/drei';
import { SceneEnvironment } from '../types';

interface SceneControllerProps {
  environment: SceneEnvironment;
  children: React.ReactNode;
}

const SceneController: React.FC<SceneControllerProps> = ({ environment, children }) => {
  
  const getPreset = () => {
    switch (environment) {
      case SceneEnvironment.NIGHT_DRIVE:
        return "night";
      case SceneEnvironment.OFFICE:
        return "warehouse"; // Good approximation for artificial light
      case SceneEnvironment.STUDIO:
      default:
        return "studio";
    }
  };

  const getBackground = () => {
     // In a real app, these would be high-res HDRI or colors
     return environment === SceneEnvironment.NIGHT_DRIVE ? '#050510' : '#f0f0f0';
  };

  return (
    <>
       {/* Ambient Setup */}
      <color attach="background" args={[environment === SceneEnvironment.NIGHT_DRIVE ? '#000000' : '#e5e7eb']} />
      
      <Stage
        intensity={environment === SceneEnvironment.NIGHT_DRIVE ? 0.2 : 1}
        environment={getPreset()}
        adjustCamera={false} // We control camera manually
        shadows={{ type: 'accumulative', color: '#000000', opacity: 0.2 }}
      >
        {children}
      </Stage>

      <Environment preset={getPreset()} background={false} blur={0.8} />
      
      {/* Additional Manual Lights for specific effects */}
      {environment === SceneEnvironment.NIGHT_DRIVE && (
        <>
          {/* Headlights effect */}
          <spotLight position={[5, 0, 10]} intensity={20} color="#ffffee" angle={0.5} penumbra={1} distance={20} />
          <spotLight position={[-5, 0, 10]} intensity={15} color="#ffffee" angle={0.5} penumbra={1} distance={20} />
          {/* Street light tint */}
          <pointLight position={[0, 10, -5]} intensity={5} color="#ffaa00" />
        </>
      )}

       {environment === SceneEnvironment.OFFICE && (
        <rectAreaLight position={[0, 5, 5]} width={10} height={2} intensity={5} color="#ccddff" />
      )}
    </>
  );
};

export default SceneController;
