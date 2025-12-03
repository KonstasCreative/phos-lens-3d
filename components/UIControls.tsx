import React, { useMemo } from 'react';
import { LensShape, CoatingType, MaterialIndex, SceneEnvironment, LensConfig, FrameType } from '../types';
import { calculateLensThickness, getMaterialName } from '../utils/lensMath';

interface UIControlsProps {
  config: LensConfig;
  setConfig: React.Dispatch<React.SetStateAction<LensConfig>>;
  scene: SceneEnvironment;
  setScene: (s: SceneEnvironment) => void;
  toggleAR: () => void;
  isAR: boolean;
  onChatOpen: () => void;
}

const UIControls: React.FC<UIControlsProps> = ({ 
  config, setConfig, scene, setScene, toggleAR, isAR, onChatOpen 
}) => {
  
  const handleChange = (field: keyof LensConfig, value: number | FrameType) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  // Real-time calculation of thickness for ALL indices to display in table
  const thicknessData = useMemo(() => {
    return Object.values(MaterialIndex)
      .filter(v => typeof v === 'number')
      .map(idx => {
        const indexVal = idx as number;
        const result = calculateLensThickness(
          config.sphere, 
          config.cylinder, 
          indexVal, 
          config.eyesize,
          config.lensHeight,
          config.dbl,
          config.patientPD,
          config.frameType
        );
        
        return {
          index: indexVal,
          name: getMaterialName(indexVal),
          center: result.center,
          edge: result.edge,
          isSelected: config.index === indexVal
        };
      });
  }, [config.sphere, config.cylinder, config.index, config.eyesize, config.lensHeight, config.dbl, config.patientPD, config.frameType]);

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-2 md:p-4 z-10 overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="bg-black/60 p-3 rounded-xl backdrop-blur-md border border-white/10">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tighter text-white drop-shadow-md">
            PHOS<span className="text-blue-400">LENS</span> 3D
          </h1>
          <p className="text-[10px] md:text-xs text-gray-300">Advanced Optical Thickness Calculator</p>
        </div>
        
        <div className="flex gap-2">
           <button 
            onClick={toggleAR}
            className={`px-3 py-1.5 md:px-4 md:py-2 rounded-full text-sm font-bold transition-all shadow-lg ${isAR ? 'bg-red-500 text-white' : 'bg-white/10 backdrop-blur-md text-white border border-white/20 hover:bg-white/20'}`}
          >
            {isAR ? 'Stop AR' : 'AR View'}
          </button>
           <button 
            onClick={onChatOpen}
            className="px-3 py-1.5 md:px-4 md:py-2 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-bold hover:from-blue-500 hover:to-indigo-500 shadow-[0_0_15px_rgba(37,99,235,0.5)] transition-all flex items-center gap-2"
          >
            <span>🤖 AI Assistant</span>
          </button>
        </div>
      </div>

      {/* Thickness Simulation Table */}
      {!isAR && (
        <div className="absolute top-20 right-4 pointer-events-auto w-80 bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-xl p-4 shadow-2xl hidden md:block z-20">
           <div className="flex justify-between items-center border-b border-gray-700 pb-2 mb-2">
             <h3 className="text-xs font-bold text-blue-300 uppercase tracking-widest">
               Thickness Simulation
             </h3>
             <div className="text-[9px] text-right text-gray-500">
               <span className="block">Decentration: {(((config.eyesize + config.dbl) - config.patientPD)/2).toFixed(1)}mm</span>
             </div>
           </div>
           
           <div className="space-y-1">
             <div className="grid grid-cols-12 text-[9px] text-gray-500 uppercase tracking-wider pb-1 px-2 font-semibold">
               <span className="col-span-4">Material</span>
               <span className="col-span-4 text-center">Center</span>
               <span className="col-span-4 text-right">Edge (Max)</span>
             </div>
             {thicknessData.map((data) => (
               <button 
                  key={data.index} 
                  onClick={() => setConfig(prev => ({...prev, index: data.index as MaterialIndex}))}
                  className={`w-full grid grid-cols-12 items-center text-xs p-2 rounded transition-all group ${data.isSelected ? 'bg-blue-600 shadow-lg ring-1 ring-blue-400' : 'hover:bg-white/5 border border-transparent'}`}
               >
                 <div className="col-span-4 text-left">
                    <span className={`block font-medium truncate ${data.isSelected ? 'text-white' : 'text-gray-300'}`}>
                      {data.name.split('(')[0]}
                    </span>
                    <span className={`text-[9px] ${data.isSelected ? 'text-blue-200' : 'text-gray-500'}`}>
                      n={data.index.toFixed(2)}
                    </span>
                 </div>
                 
                 <div className={`col-span-4 text-center font-mono font-bold ${data.isSelected ? 'text-white' : 'text-gray-300'}`}>
                    {data.center}
                 </div>
                 
                 <div className={`col-span-4 text-right font-mono font-bold ${data.isSelected ? 'text-white' : 'text-gray-300'}`}>
                    {data.edge}
                 </div>
                 
                 {/* Visual Bar inside row (Edge Thickness) */}
                 <div className="col-span-12 h-1 bg-gray-800 mt-1.5 rounded-full overflow-hidden w-full relative">
                    <div 
                      className={`h-full absolute left-0 top-0 transition-all duration-500 ${data.isSelected ? 'bg-blue-300' : 'bg-gray-500 group-hover:bg-gray-400'}`}
                      style={{ width: `${Math.min(100, (data.edge / 10) * 100)}%` }}
                    />
                 </div>
               </button>
             ))}
           </div>
        </div>
      )}

      {/* Main Controls Bottom Panel */}
      <div className="pointer-events-auto bg-black/80 backdrop-blur-xl border-t border-white/10 p-4 md:p-6 rounded-t-3xl md:rounded-3xl md:m-4 md:mb-0 md:max-w-7xl md:mx-auto w-full transition-all max-h-[50vh] overflow-y-auto custom-scrollbar">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Column 1: Frame Parameters */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-yellow-400 text-xs font-bold uppercase tracking-widest border-b border-white/10 pb-1">Frame Dimensions</h3>
            
            <div className="grid grid-cols-2 gap-2">
                <div className="bg-white/5 p-2 rounded-lg">
                   <div className="flex justify-between mb-1">
                     <label className="text-gray-400 text-[9px] uppercase font-bold">Width (A)</label>
                     <span className="text-yellow-300 text-[10px] font-mono">{config.eyesize}mm</span>
                   </div>
                   <input type="range" min="40" max="65" step="1" value={config.eyesize} onChange={(e) => handleChange('eyesize', parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-yellow-500" />
                </div>
                <div className="bg-white/5 p-2 rounded-lg">
                   <div className="flex justify-between mb-1">
                     <label className="text-gray-400 text-[9px] uppercase font-bold">Height (B)</label>
                     <span className="text-yellow-300 text-[10px] font-mono">{config.lensHeight}mm</span>
                   </div>
                   <input type="range" min="20" max="55" step="1" value={config.lensHeight} onChange={(e) => handleChange('lensHeight', parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-yellow-500" />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div className="bg-white/5 p-2 rounded-lg">
                   <div className="flex justify-between mb-1">
                     <label className="text-gray-400 text-[9px] uppercase font-bold">Bridge</label>
                     <span className="text-yellow-300 text-[10px] font-mono">{config.dbl}mm</span>
                   </div>
                   <input type="range" min="14" max="24" step="1" value={config.dbl} onChange={(e) => handleChange('dbl', parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-yellow-500" />
                </div>
                <div className="bg-white/5 p-2 rounded-lg border border-yellow-500/20">
                   <div className="flex justify-between mb-1">
                     <label className="text-gray-200 text-[9px] uppercase font-bold">PD</label>
                     <span className="text-white text-[10px] font-mono">{config.patientPD}mm</span>
                   </div>
                   <input type="range" min="54" max="76" step="1" value={config.patientPD} onChange={(e) => handleChange('patientPD', parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-white" />
                </div>
            </div>

            <div className="bg-white/5 p-2 rounded-lg">
                 <label className="text-gray-400 text-[9px] uppercase font-bold block mb-1">Frame Type</label>
                 <select 
                    value={config.frameType} 
                    onChange={(e) => handleChange('frameType', e.target.value as FrameType)}
                    className="w-full bg-gray-800 text-white text-xs border border-gray-600 rounded p-1 focus:outline-none focus:border-yellow-500"
                 >
                    {Object.values(FrameType).map(t => (
                        <option key={t} value={t}>{t}</option>
                    ))}
                 </select>
            </div>
          </div>

          {/* Column 2: Prescription */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-blue-400 text-xs font-bold uppercase tracking-widest border-b border-white/10 pb-1">Prescription</h3>
            
            <div className="bg-white/5 p-3 rounded-lg border border-white/5">
              <div className="flex justify-between mb-1">
                 <label className="text-gray-300 text-xs font-semibold">Sphere</label>
                 <span className="text-blue-300 text-xs font-mono">{config.sphere > 0 ? '+' : ''}{config.sphere.toFixed(2)}</span>
              </div>
              <input type="range" min="-12" max="8" step="0.25" value={config.sphere} onChange={(e) => handleChange('sphere', parseFloat(e.target.value))} className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500" />
            </div>

            <div className="flex gap-2">
              <div className="bg-white/5 p-2 rounded-lg flex-1">
                <div className="flex justify-between mb-1">
                   <label className="text-gray-300 text-[10px] uppercase font-bold">Cyl</label>
                   <span className="text-blue-300 text-xs font-mono">{config.cylinder.toFixed(2)}</span>
                </div>
                <input type="range" min="-6" max="0" step="0.25" value={config.cylinder} onChange={(e) => handleChange('cylinder', parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500" />
              </div>
              <div className="bg-white/5 p-2 rounded-lg flex-1">
                <div className="flex justify-between mb-1">
                   <label className="text-gray-300 text-[10px] uppercase font-bold">Axis</label>
                   <span className="text-purple-300 text-xs font-mono">{config.axis}°</span>
                </div>
                <input type="range" min="0" max="180" step="1" value={config.axis} onChange={(e) => handleChange('axis', parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500" />
              </div>
            </div>
          </div>

          {/* Column 3: Material */}
          <div className="md:col-span-3 space-y-4">
             <h3 className="text-green-400 text-xs font-bold uppercase tracking-widest border-b border-white/10 pb-1">Material</h3>

             <div className="grid grid-cols-1 gap-1">
                {Object.values(MaterialIndex).filter(v => typeof v === 'number').map((idx) => {
                   const indexNum = idx as number;
                   return (
                    <button
                      key={indexNum}
                      onClick={() => setConfig(prev => ({...prev, index: indexNum as MaterialIndex}))}
                      className={`relative p-2 rounded text-left border transition-all overflow-hidden flex justify-between items-center ${config.index === indexNum ? 'border-green-400 bg-green-900/30 text-white' : 'border-gray-800 text-gray-500 hover:bg-white/5'}`}
                    >
                      <span className="text-xs font-medium">{getMaterialName(indexNum).split('(')[0]}</span>
                      <span className="text-[10px] font-mono opacity-70">{indexNum.toFixed(2)}</span>
                    </button>
                   );
                })}
              </div>
          </div>

          {/* Column 4: Finish */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-purple-400 text-xs font-bold uppercase tracking-widest border-b border-white/10 pb-1">Coating & Scene</h3>

            <div className="space-y-1">
                {Object.values(CoatingType).map(coating => (
                  <button
                    key={coating}
                    onClick={() => setConfig(prev => ({...prev, coating}))}
                    className={`w-full px-2 py-1.5 rounded text-[10px] text-left border transition-all ${config.coating === coating ? 'border-purple-400 bg-purple-900/30 text-purple-100' : 'border-gray-800 text-gray-500 hover:border-gray-600'}`}
                  >
                    {coating}
                  </button>
                ))}
            </div>

            <div className="bg-gray-800/50 p-2 rounded-lg mt-2">
              <div className="flex gap-1">
                {Object.values(SceneEnvironment).map(env => (
                  <button
                    key={env}
                    onClick={() => setScene(env)}
                    className={`flex-1 py-1 rounded text-[9px] font-medium transition-all border ${scene === env ? 'bg-gray-700 text-white border-gray-500' : 'bg-transparent border-transparent text-gray-500 hover:bg-white/5'}`}
                  >
                    {env}
                  </button>
                ))}
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};

export default UIControls;