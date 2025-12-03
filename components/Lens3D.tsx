import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { LensShape, CoatingType, LensConfig } from '../types';
import { calculateSag, calculateLensThickness } from '../utils/lensMath';

interface Lens3DProps {
  config: LensConfig;
  showCrossSection: boolean;
}

// Visual scale: 1 ThreeJS unit = 10mm
const SCALE_UNIT = 10;

const Lens3D: React.FC<Lens3DProps> = ({ config, showCrossSection }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  // Material Definition
  const materialProps = useMemo(() => {
    const baseProps = {
      transmission: 0.98,
      opacity: 1,
      roughness: 0,
      ior: config.index,
      clearcoat: 1,
      clearcoatRoughness: 0,
      thickness: 1.5,
      side: THREE.DoubleSide
    };

    switch (config.coating) {
      case CoatingType.ANTI_REFLECTIVE:
        return {
          ...baseProps,
          reflectivity: 0.1,
          sheen: 0.5,
          sheenColor: new THREE.Color('#55ff99'),
        };
      case CoatingType.BLUE_CONTROL:
        return {
          ...baseProps,
          reflectivity: 0.3,
          sheen: 0.8,
          sheenColor: new THREE.Color('#3344ff'),
          attenuationColor: '#fffef0'
        };
      case CoatingType.HYDROPHOBIC:
        return {
          ...baseProps,
          roughness: 0.02,
          reflectivity: 0.2,
        };
      case CoatingType.STANDARD:
      default:
        return {
          ...baseProps,
          reflectivity: 0.8,
          transmission: 0.95,
        };
    }
  }, [config.coating, config.index]);

  // Procedural Lens Geometry
  const geometry = useMemo(() => {
    // We visualize using Eyesize as diameter
    const diameter = config.eyesize;
    const radius = diameter / 2;
    
    // Use updated math util to get the REAL edge thickness considering decentration & B measurement
    const thicknessResult = calculateLensThickness(
      config.sphere,
      config.cylinder,
      config.index,
      config.eyesize,
      config.lensHeight,
      config.dbl,
      config.patientPD,
      config.frameType
    );

    // Physics - Base Curve Selection
    let baseCurve = 5.0;
    if (config.sphere > 4) baseCurve = 8.0;
    else if (config.sphere > 0) baseCurve = 6.0;
    else if (config.sphere > -4) baseCurve = 4.0;
    else if (config.sphere > -8) baseCurve = 2.0;
    else baseCurve = 0.5;

    const r1 = (1000 * (config.index - 1)) / baseCurve;
    
    // We construct the mesh to strictly match the calculated center and edge thickness.
    // Center Thickness from Calculation
    const tc = thicknessResult.center;

    // Geometry Arrays
    const radialSegments = 72;
    const ringSegments = 32;
    const vertices: number[] = [];
    const indices: number[] = [];
    const uvs: number[] = [];

    const addVertex = (r: number, theta: number, isFront: boolean) => {
      // Create elliptical shape if Lens Height < Lens Width
      // Aspect ratio for shape
      const aspectRatio = config.lensHeight / config.eyesize;
      
      const x = r * Math.cos(theta);
      const y = (r * aspectRatio) * Math.sin(theta); // Scale Y to match B measurement
      
      // Calculate Z
      // Front Surface: Standard Sphere
      // We use the 'r' (unscaled) for curvature calculation or scaled?
      // Curvature is usually spherical regardless of outline. 
      // Distance from center for sag calculation:
      const distFromCenter = Math.sqrt(x*x + y*y);
      
      const s1 = calculateSag(r1, distFromCenter * 2);
      const zFront = (tc / 2) - s1;

      // Back Surface construction to match Calculated Edge Thickness
      // If we are at the edge (distFromCenter = approx radius * scalar), we want thickness = thicknessResult.edge (at temporal side)
      // Since our calculation is precise, we can derive the back curve.
      // But for visualization, let's just use the calculated edge thickness to interpolate.
      
      // Calculate target thickness at this specific point (parabolic interpolation visual)
      // Thickness(r) = Center + K*r^2
      // We know Center and Max Edge.
      const maxR = Math.sqrt(Math.pow(config.eyesize/2, 2) + Math.pow(config.lensHeight/2, 2)); // Approx max radius of frame
      const deltaT = thicknessResult.edge - thicknessResult.center;
      const t_at_r = thicknessResult.center + (deltaT * (Math.pow(distFromCenter/maxR, 2))); // Simple parabolic interpolation
      
      // If Minus: Edge > Center. deltaT > 0.
      // If Plus: Edge < Center. deltaT < 0.
      
      // zBack = zFront - t_at_r
      const zBack = zFront - t_at_r;

      const z = isFront ? zFront : zBack;

      vertices.push(x / SCALE_UNIT, y / SCALE_UNIT, z / SCALE_UNIT);
      uvs.push((x / diameter) + 0.5, (y / diameter) + 0.5);
    };

    // Generate Vertices (Front & Back Faces)
    for (let face = 0; face < 2; face++) {
      const isFront = face === 0;
      for (let i = 0; i <= ringSegments; i++) {
        const r = (i / ringSegments) * radius;
        for (let j = 0; j <= radialSegments; j++) {
          const theta = (j / radialSegments) * Math.PI * 2;
          addVertex(r, theta, isFront);
        }
      }
    }

    // Generate Indices
    const verticesPerFace = (ringSegments + 1) * (radialSegments + 1);
    
    const pushQuad = (a: number, b: number, c: number, d: number, flip: boolean) => {
      if (flip) {
        indices.push(a, d, b);
        indices.push(b, d, c);
      } else {
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    };

    for (let face = 0; face < 2; face++) {
      const offset = face * verticesPerFace;
      const flip = face === 1;
      
      for (let i = 0; i < ringSegments; i++) {
        for (let j = 0; j < radialSegments; j++) {
          const a = offset + i * (radialSegments + 1) + j;
          const b = offset + (i + 1) * (radialSegments + 1) + j;
          const c = offset + (i + 1) * (radialSegments + 1) + (j + 1);
          const d = offset + i * (radialSegments + 1) + (j + 1);
          pushQuad(a, b, c, d, flip);
        }
      }
    }

    // Side Wall
    const frontOuterStart = ringSegments * (radialSegments + 1);
    const backOuterStart = verticesPerFace + frontOuterStart;
    
    for (let j = 0; j < radialSegments; j++) {
      const f1 = frontOuterStart + j;
      const f2 = frontOuterStart + j + 1;
      const b1 = backOuterStart + j;
      const b2 = backOuterStart + j + 1;
      pushQuad(f1, b1, b2, f2, true); 
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    
    return geo;
  }, [config.sphere, config.cylinder, config.index, config.eyesize, config.lensHeight, config.dbl, config.patientPD, config.frameType]);

  return (
    <group>
      <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow>
        <meshPhysicalMaterial {...materialProps} />
      </mesh>
    </group>
  );
};

export default Lens3D;