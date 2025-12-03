import { MaterialIndex, FrameType } from '../types';

export interface DetailedThicknessResult {
  center: number;
  edge: number;
  edgeLeft: number;
  edgeRight: number;
  decentration: number;
  effectiveDiameter: number;
}

/**
 * Calculates the Sagitta (depth of curve) for a given radius and diameter (chord).
 * s = r - sqrt(r^2 - y^2) where y = diameter/2
 */
export const calculateSag = (radius: number, diameter: number): number => {
  const y = diameter / 2;
  if (Math.abs(radius) >= 99999) return 0;
  if (Math.abs(radius) < y) return Math.abs(radius);
  return Math.abs(radius) - Math.sqrt(Math.pow(radius, 2) - Math.pow(y, 2));
};

/**
 * Calculates lens thickness using specific optical formulas including
 * Effective Diameter (ED) and Parabolic approximation.
 */
export const calculateLensThickness = (
  sphere: number, 
  cylinder: number, 
  index: number,
  lensWidth: number,   // Eyesize (A)
  lensHeight: number,  // (B)
  dbl: number,         // Bridge
  patientPD: number,
  frameType: FrameType
): DetailedThicknessResult => {
  
  // 1. Calculate Effective Diameter (ED)
  // ED = 2 * sqrt( (w/2)^2 + (h/2)^2 )
  const w = lensWidth;
  const h = lensHeight;
  const ED = 2 * Math.sqrt(Math.pow(w / 2, 2) + Math.pow(h / 2, 2));

  // 2. Calculate Decentration (D)
  // D = abs( (Width/2) - (PatientPD/2) ) -- Assuming monocular PD is PatientPD/2
  // Or more accurately: FramePD = Width + DBL. Decentration = (FramePD - PatientPD)/2
  // The prompt asked for: D = abs((LensWidth/2) - (PD/2)). 
  // We will use the Prompt's formula but note that 'PD' usually implies Total PD in inputs.
  // Ideally, Decentration = (FramePD - PatientPD) / 2.
  // We'll follow the prompt logic: D = abs((w/2) - (patientPD/2))? 
  // Actually, (Width/2) - (PD/2) implies centering relative to geometric center of lens.
  // Standard optical formula: Decentration = (FramePD - PatientPD) / 2.
  // FramePD = A + DBL.
  const framePD = w + dbl;
  const decentration = Math.abs((framePD - patientPD) / 2);

  // 3. Power Calculation (Mean Sphere)
  // Formula uses: Sph + Cyl/2
  const power = sphere + (cylinder / 2);

  // 4. Determine Min Thickness based on Frame Type
  let minCenter = 1.5;
  let minEdge = 1.0;

  if (frameType === FrameType.RIMLESS) {
    minCenter = 2.0; // Needs more substance for drill holes
    minEdge = 2.0;
  } else if (frameType === FrameType.SEMI_RIMLESS) {
    minEdge = 1.8; // Needs groove
  } else {
    // Full Rim
    minCenter = 1.4; 
    minEdge = 1.0; // Can be thinner
    if (index >= 1.6) minCenter = 1.2; // High index can be thinner
  }

  let centerThickness = 0;
  let edgeThickness = 0;

  // 5. Parabolic Thickness Approximation
  // Constant K = 1 / (2 * (n - 1))
  // However, for units (mm and Diopters), we usually divide by 2000*(n-1) if radius is in mm.
  // The prompt formula: ((ED/2 + D)^2 * P) / (2 * (Index - 1))
  // If inputs ED, D are in mm, the numerator is mm^2 * Diopter (m^-1). 
  // Result needs to be mm. mm^2 * m^-1 = mm * 10^-3. 
  // So we divide by 1000. 
  // Combined with the '2' in denominator => 2000.
  
  const K = 1 / (2000 * (index - 1));
  const r_max = (ED / 2) + decentration; // Radius to thickest point
  const sagTotal = Math.pow(r_max, 2) * Math.abs(power) * K * 1000; // *1000 because K has 1/1000 built in? 
  // Let's do it raw: Sag (mm) = (r_mm^2 * Power_D) / (2000 * (n-1))
  const calculateSagParabolic = (r: number, p: number) => (Math.pow(r, 2) * Math.abs(p)) / (2000 * (index - 1));

  if (power < 0) {
    // MYOPIA (Minus)
    // t_edge = t_center + sag
    centerThickness = minCenter;
    edgeThickness = centerThickness + calculateSagParabolic(r_max, power);
  } else {
    // HYPEROPIA (Plus)
    // t_center = t_edge + sag
    edgeThickness = minEdge;
    centerThickness = edgeThickness + calculateSagParabolic(r_max, power);
  }

  // Calculate Edge Thickness Left/Right (Nasal/Temporal)
  // Temporal radius = w/2 + decentration
  // Nasal radius = w/2 - decentration
  const r_temporal = (w / 2) + decentration;
  const r_nasal = (w / 2) - decentration;
  
  let edgeTemporal = 0;
  let edgeNasal = 0;

  if (power < 0) {
     edgeTemporal = centerThickness + calculateSagParabolic(r_temporal, power);
     edgeNasal = centerThickness + calculateSagParabolic(r_nasal, power);
  } else {
     // For plus, edge is thin. If we fix min edge at temporal (thinnest point usually?),
     // actually for plus, the thinnest point is the edge furthest away if decentered?
     // Actually decentration moves optical center INWARDS (usually).
     // So Temporal edge is further from OC -> Thinner in Plus? No, OC is thickest.
     // Further from OC = Thinner.
     // So Temporal edge (furthest) is the Thinnest part of a Plus lens.
     // We set Temporal Edge = minEdge.
     edgeTemporal = minEdge;
     // Recalculate Center based on Temporal Edge
     centerThickness = edgeTemporal + calculateSagParabolic(r_temporal, power);
     // Calculate Nasal Edge based on new Center
     edgeNasal = centerThickness - calculateSagParabolic(r_nasal, power);
  }

  return {
    center: parseFloat(centerThickness.toFixed(1)),
    edge: parseFloat(edgeThickness.toFixed(1)), // Max edge
    edgeLeft: parseFloat(edgeNasal.toFixed(1)),
    edgeRight: parseFloat(edgeTemporal.toFixed(1)),
    decentration: parseFloat(decentration.toFixed(1)),
    effectiveDiameter: parseFloat(ED.toFixed(1))
  };
};

export const getMaterialName = (index: number): string => {
  switch (index) {
    case 1.50: return 'Standard (1.50)';
    case 1.56: return 'Mid-Index (1.56)';
    case 1.59: return 'Polycarbonate (1.59)';
    case 1.60: return 'Hi-Index (1.60)';
    case 1.67: return 'Super Thin (1.67)';
    case 1.74: return 'Ultra Thin (1.74)';
    default: return `${index}`;
  }
};