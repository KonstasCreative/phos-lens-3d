export enum LensShape {
  ROUND = 'Round',
  SQUARE = 'Square',
  OVAL = 'Oval',
  CAT_EYE = 'Cat Eye'
}

export enum CoatingType {
  STANDARD = 'Standard (Uncoated)',
  ANTI_REFLECTIVE = 'Anti-Reflective (AR)',
  BLUE_CONTROL = 'Blue Light Control',
  HYDROPHOBIC = 'Hydrophobic'
}

// Using numeric enum for direct math calculations
export enum MaterialIndex {
  ORGANIC_1_50 = 1.50,
  ORGANIC_1_56 = 1.56,
  POLYCARBONATE_1_59 = 1.59,
  MR8_1_60 = 1.60,
  MR7_1_67 = 1.67,
  MR174_1_74 = 1.74
}

export enum FrameType {
  FULL_RIM = 'Full Rim',
  RIMLESS = 'Rimless',
  SEMI_RIMLESS = 'Semi-Rimless'
}

export enum SceneEnvironment {
  STUDIO = 'Studio',
  NIGHT_DRIVE = 'Night Drive',
  OFFICE = 'Office Light'
}

export interface LensConfig {
  shape: LensShape;
  coating: CoatingType;
  index: MaterialIndex;
  sphere: number;      // Spherical Power (SPH)
  cylinder: number;    // Astigmatism Power (CYL)
  axis: number;        // Axis (0-180)
  
  // Frame & Face Parameters
  eyesize: number;     // 'A' measurement (Lens Width)
  lensHeight: number;  // 'B' measurement (Lens Height)
  dbl: number;         // Distance Between Lenses (Bridge)
  patientPD: number;   // Pupillary Distance
  frameType: FrameType;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}