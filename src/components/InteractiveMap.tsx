import React, { useState } from 'react';
import { Issue } from '../types';
import { 
  MapPin, 
  Plus, 
  Construction, 
  Droplet, 
  Lightbulb, 
  Trash2, 
  Trees, 
  Info,
  Compass,
  Layers,
  TrafficCone,
  ShieldAlert,
  X,
  ThumbsUp,
  Clock,
  AlertTriangle
} from 'lucide-react';
import { motion } from 'motion/react';

interface InteractiveMapProps {
  issues: Issue[];
  selectedIssueId: string | null;
  onSelectIssue: (issue: Issue) => void;
  onSelectLocation?: (x: number, y: number) => void;
  reportModeLocation: { x: number; y: number } | null;
}

export default function InteractiveMap({
  issues,
  selectedIssueId,
  onSelectIssue,
  onSelectLocation,
  reportModeLocation
}: InteractiveMapProps) {
  const [mapType, setMapType] = useState<'standard' | 'satellite'>('standard');
  const selectedIssue = issues.find(i => i.id === selectedIssueId);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "Roads & Sidewalks":
        return <Construction className="w-3.5 h-3.5 text-orange-400" />;
      case "Water & Utilities":
        return <Droplet className="w-3.5 h-3.5 text-blue-400" />;
      case "Public Lighting":
        return <Lightbulb className="w-3.5 h-3.5 text-yellow-400" />;
      case "Waste Management":
        return <Trash2 className="w-3.5 h-3.5 text-emerald-400" />;
      case "Parks & Public Spaces":
        return <Trees className="w-3.5 h-3.5 text-green-400" />;
      case "Traffic & Signs":
        return <TrafficCone className="w-3.5 h-3.5 text-rose-400" />;
      case "Safety & Accessibility":
        return <ShieldAlert className="w-3.5 h-3.5 text-fuchsia-400" />;
      default:
        return <MapPin className="w-3.5 h-3.5 text-terminal-ink" />;
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'bg-red-500 ring-red-300 border-red-600 text-red-500';
      case 'high': return 'bg-orange-500 ring-orange-200 border-orange-600 text-orange-500';
      case 'medium': return 'bg-amber-500 ring-amber-100 border-amber-600 text-amber-500';
      case 'low': return 'bg-blue-500 ring-blue-100 border-blue-600 text-blue-500';
      default: return 'bg-slate-500 ring-slate-100 border-slate-600 text-slate-500';
    }
  };

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onSelectLocation) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    onSelectLocation(x, y);
  };

  return (
    <div id="interactive-map-container" className="relative w-full h-[450px] bg-terminal-bg rounded border border-terminal-border overflow-hidden flex flex-col select-none">
      {/* Map Control Overlay */}
      <div className="absolute top-4 left-4 z-10 flex gap-2">
        <div className="bg-terminal-bg/95 backdrop-blur-md px-3 py-1.5 rounded border border-terminal-border flex items-center gap-1.5 text-terminal-ink">
          <Compass className="w-4 h-4 text-terminal-accent animate-spin-slow" />
          <span className="text-xs font-mono font-bold uppercase tracking-widest">TACTICAL_MAP_V2</span>
        </div>

        <div className="bg-terminal-bg/95 backdrop-blur-md rounded border border-terminal-border flex p-0.5 text-terminal-ink">
          <button 
            id="map-type-standard"
            onClick={() => setMapType('standard')}
            className={`px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded transition-all ${mapType === 'standard' ? 'bg-terminal-accent text-terminal-bg' : 'text-terminal-ink/60 hover:text-terminal-ink'}`}
          >
            Vector
          </button>
          <button 
            id="map-type-satellite"
            onClick={() => setMapType('satellite')}
            className={`px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded transition-all ${mapType === 'satellite' ? 'bg-terminal-accent text-terminal-bg' : 'text-terminal-ink/60 hover:text-terminal-ink'}`}
          >
            Hybrid
          </button>
        </div>
      </div>

      <div className="absolute top-4 right-4 z-10 bg-terminal-bg/95 backdrop-blur-md px-3 py-2 rounded border border-terminal-border text-[10px] text-terminal-ink/60 max-w-[200px] pointer-events-none">
        <p className="font-bold text-terminal-accent font-mono mb-1 uppercase tracking-widest">LEGEND (URGENCY)</p>
        <div className="grid grid-cols-2 gap-1 font-mono text-[9px]">
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span> CRITICAL</div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500"></span> HIGH</div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span> MEDIUM</div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"></span> LOW</div>
        </div>
      </div>

      <div className="absolute bottom-4 left-4 z-10 bg-terminal-bg/95 backdrop-blur-md px-3 py-1.5 rounded border border-terminal-accent text-[10px] font-mono text-terminal-accent max-w-[320px] pointer-events-none flex items-center gap-1.5 animate-pulse uppercase tracking-wider">
        <Info className="w-3.5 h-3.5 text-terminal-accent flex-shrink-0" />
        <span>CLICK ON MAP TO FILE PIN AND RE-TRIAGE DISTRICT DATA</span>
      </div>

      {/* SVG Map Render */}
      <svg 
        id="community-svg-canvas"
        className="w-full h-full cursor-crosshair transition-colors duration-500" 
        onClick={handleMapClick}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {mapType === 'standard' ? (
          <>
            {/* Standard Vector Map Base */}
            <rect width="100" height="100" fill="#0C0C0D" />
            
            {/* Parks / Green Zones */}
            <path d="M 5,75 Q 20,85 45,85 L 45,95 L 5,95 Z" fill="#062F16" opacity="0.6" />
            <circle cx="30" cy="85" r="12" fill="#062F16" opacity="0.4" />
            <text x="22" y="86" fill="#00FF9C" className="text-[2.2px] font-semibold tracking-wide font-mono" opacity="0.6">RIVERSIDE PARK</text>

            <rect x="75" y="5" width="20" height="25" fill="#062F16" opacity="0.5" rx="1" />
            <text x="77" y="15" fill="#00FF9C" className="text-[2px] font-semibold tracking-wide font-mono" opacity="0.6">NORTH GROVE</text>

            {/* Canal / Waterways */}
            <path d="M 0,25 C 20,28 40,22 60,30 T 100,28 L 100,34 C 80,34 60,32 40,36 T 0,33 Z" fill="#112D4E" />
            <text x="75" y="32" fill="#00FF9C" className="text-[2px] font-medium italic font-mono" opacity="0.7">Riverside Canal</text>

            {/* Roads & Grids */}
            {/* Maple Avenue (Vertical-ish) */}
            <line x1="25" y1="0" x2="25" y2="100" stroke="#1A1A1E" strokeWidth="5" />
            <line x1="25" y1="0" x2="25" y2="100" stroke="#00FF9C" strokeWidth="0.4" strokeDasharray="1.5,1.5" opacity="0.8" />
            <text x="21" y="45" fill="#E0E0E0" className="text-[2px] font-semibold uppercase tracking-widest origin-center -rotate-90 font-mono">Maple Avenue</text>

            {/* Pine Avenue (Vertical-ish) */}
            <line x1="50" y1="0" x2="45" y2="100" stroke="#1A1A1E" strokeWidth="5.5" />
            <line x1="50" y1="0" x2="45" y2="100" stroke="#00FF9C" strokeWidth="0.4" strokeDasharray="1.5,1.5" opacity="0.8" />
            <text x="44" y="60" fill="#E0E0E0" className="text-[2px] font-semibold uppercase tracking-widest origin-center -rotate-87 font-mono">Pine Avenue</text>

            {/* Oak Street (Horizontal) */}
            <line x1="0" y1="20" x2="100" y2="20" stroke="#1A1A1E" strokeWidth="4.5" />
            <line x1="0" y1="20" x2="100" y2="20" stroke="#00FF9C" strokeWidth="0.4" strokeDasharray="1.5,1.5" opacity="0.8" />
            <text x="3" y="18.5" fill="#E0E0E0" className="text-[2px] font-semibold uppercase tracking-widest font-mono">Oak Street</text>

            {/* Elm Street (Horizontal) */}
            <line x1="0" y1="55" x2="100" y2="55" stroke="#1A1A1E" strokeWidth="4.5" />
            <line x1="0" y1="55" x2="100" y2="55" stroke="#00FF9C" strokeWidth="0.4" strokeDasharray="1.5,1.5" opacity="0.8" />
            <text x="3" y="53.5" fill="#E0E0E0" className="text-[2px] font-semibold uppercase tracking-widest font-mono">Elm Street</text>

            {/* 5th Intersection */}
            <line x1="0" y1="35" x2="100" y2="35" stroke="#1A1A1E" strokeWidth="3" />
            <text x="80" y="38" fill="#00FF9C" className="text-[1.8px] font-medium font-mono" opacity="0.6">5th Ave</text>
          </>
        ) : (
          <>
            {/* Satellite Hybrid Map Base */}
            <rect width="100" height="100" fill="#0C0C0D" />
            
            {/* Textured Vegetation Zones */}
            <path d="M 5,75 Q 20,85 45,85 L 45,95 L 5,95 Z" fill="#062F16" opacity="0.8" />
            <circle cx="30" cy="85" r="12" fill="#062F16" />

            {/* Waterways in Satellite */}
            <path d="M 0,25 C 20,28 40,22 60,30 T 100,28 L 100,34 C 80,34 60,32 40,36 T 0,33 Z" fill="#0c1e30" />

            {/* Dark Mode Roadways */}
            <line x1="25" y1="0" x2="25" y2="100" stroke="#1A1A1E" strokeWidth="4.5" />
            <line x1="25" y1="0" x2="25" y2="100" stroke="#00FF9C" strokeWidth="0.4" strokeDasharray="2,2" opacity="0.6" />
            <line x1="50" y1="0" x2="45" y2="100" stroke="#1A1A1E" strokeWidth="5" />
            <line x1="50" y1="0" x2="45" y2="100" stroke="#00FF9C" strokeWidth="0.4" strokeDasharray="2,2" opacity="0.6" />
            <line x1="0" y1="20" x2="100" y2="20" stroke="#1A1A1E" strokeWidth="4" />
            <line x1="0" y1="55" x2="100" y2="55" stroke="#1A1A1E" strokeWidth="4" />
          </>
        )}

        {/* Building outlines / Landmarks */}
        <rect x="5" y="5" width="12" height="10" rx="1" fill="#131316" stroke="rgba(224, 224, 224, 0.1)" strokeWidth="0.3" />
        <text x="6" y="10" fill="#00FF9C" className="text-[1.8px] font-semibold uppercase font-mono" opacity="0.7">School</text>

        <rect x="35" y="4" width="10" height="8" rx="1" fill="#131316" stroke="rgba(224, 224, 224, 0.1)" strokeWidth="0.3" />
        <text x="36" y="8" fill="#00FF9C" className="text-[1.8px] font-semibold uppercase font-mono" opacity="0.7">Transit</text>
      </svg>

      {/* Render Active Issue Pins */}
      {issues.map((issue) => {
        const isSelected = selectedIssueId === issue.id;

        return (
          <div
            key={issue.id}
            id={`map-pin-${issue.id}`}
            style={{ left: `${issue.mapX}%`, top: `${issue.mapY}%` }}
            className="absolute transform -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onSelectIssue(issue);
            }}
          >
            <motion.div
              whileHover={{ scale: 1.25 }}
              animate={isSelected ? { scale: [1, 1.2, 1] } : {}}
              transition={isSelected ? { repeat: Infinity, duration: 2 } : {}}
              className="relative"
            >
              {/* Outer pulsing ring for critical/high urgency */}
              {(issue.urgency === 'critical' || issue.urgency === 'high') && (
                <span className={`absolute -inset-2 rounded-full opacity-40 animate-ping ${
                  issue.urgency === 'critical' ? 'bg-red-500' : 'bg-orange-500'
                }`} />
              )}

              {/* Pin container */}
              <div className={`w-8 h-8 rounded flex items-center justify-center border-2 transition-all ${
                isSelected 
                  ? 'bg-terminal-accent border-terminal-bg text-terminal-bg scale-110 z-30' 
                  : 'bg-terminal-bg border-terminal-border text-terminal-ink hover:border-terminal-accent hover:shadow-lg'
              }`}>
                {isSelected ? (
                  <MapPin className="w-4 h-4 text-terminal-bg animate-bounce" />
                ) : (
                  getCategoryIcon(issue.category)
                )}
              </div>

              {/* Pin status dot */}
              <span className={`absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full border border-terminal-bg flex items-center justify-center text-[7px] font-bold text-white shadow-xs ${
                issue.status === 'resolved' ? 'bg-green-500' :
                issue.status === 'in_progress' ? 'bg-blue-500' :
                issue.status === 'verified' ? 'bg-terminal-accent text-terminal-bg' : 'bg-neutral-600'
              }`}>
                {issue.status === 'resolved' ? '✓' : ''}
              </span>
            </motion.div>
          </div>
        );
      })}

      {/* Render Temp New Report Location Pin */}
      {reportModeLocation && (
        <div
          id="temp-report-pin"
          style={{ left: `${reportModeLocation.x}%`, top: `${reportModeLocation.y}%` }}
          className="absolute transform -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="flex flex-col items-center"
          >
            <div className="w-9 h-9 rounded bg-terminal-accent text-terminal-bg flex items-center justify-center border-2 border-terminal-bg ring-2 ring-terminal-accent">
              <Plus className="w-5 h-5 animate-spin-slow" />
            </div>
            <div className="bg-terminal-bg text-terminal-accent font-mono font-bold text-[9px] px-1.5 py-0.5 border border-terminal-accent rounded mt-1 whitespace-nowrap uppercase tracking-widest">
              NEW_PIN_DROP
            </div>
          </motion.div>
        </div>
      )}

      {/* Floating HUD Card with Pictures & Description when an issue is selected */}
      {selectedIssue && (
        <div 
          id="map-floating-hud-card"
          className="absolute bottom-4 right-4 left-4 md:left-auto md:w-[380px] z-30 bg-terminal-bg/95 backdrop-blur-md border-2 border-terminal-accent/30 rounded p-3 text-terminal-ink shadow-2xl transition-all"
        >
          <div className="flex gap-3">
            {/* Left Column: Image (The requested PICTURES) */}
            <div className="w-24 h-24 rounded border border-terminal-border bg-terminal-border/20 overflow-hidden flex-shrink-0 relative">
              <img 
                src={selectedIssue.imageUrl || "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=150&q=80"} 
                alt={selectedIssue.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <span className={`absolute top-1 left-1 text-[8px] font-mono font-bold px-1 py-0.5 rounded uppercase tracking-wider ${
                selectedIssue.urgency === 'critical' ? 'bg-red-500 text-white font-mono' :
                selectedIssue.urgency === 'high' ? 'bg-orange-500 text-white font-mono' :
                selectedIssue.urgency === 'medium' ? 'bg-amber-500 text-black font-mono' :
                'bg-blue-500 text-white font-mono'
              }`}>
                {selectedIssue.urgency}
              </span>
            </div>

            {/* Right Column: Info Details (The requested DESCRIPTION) */}
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-mono font-bold text-terminal-accent uppercase tracking-wider flex items-center gap-1 truncate max-w-[200px]">
                  {getCategoryIcon(selectedIssue.category)}
                  {selectedIssue.category}
                </span>
                <button
                  id="hud-close-btn"
                  onClick={() => onSelectIssue(null as any)}
                  className="p-1 rounded hover:bg-terminal-border/20 text-terminal-ink/60 hover:text-terminal-ink transition-colors cursor-pointer flex-shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <h4 className="text-xs font-bold font-syne text-white uppercase tracking-tight line-clamp-1">
                {selectedIssue.title}
              </h4>

              {/* The DESCRIPTION */}
              <p className="text-[10px] text-terminal-ink/80 leading-relaxed font-sans line-clamp-3">
                {selectedIssue.description}
              </p>

              <div className="flex items-center justify-between pt-1.5 border-t border-terminal-border/30 text-[9px] font-mono text-terminal-ink/60">
                <span className="flex items-center gap-1 uppercase">
                  <span className={`w-2 h-2 rounded-full ${
                    selectedIssue.status === 'resolved' ? 'bg-green-500' :
                    selectedIssue.status === 'in_progress' ? 'bg-blue-500' :
                    selectedIssue.status === 'verified' ? 'bg-terminal-accent' : 'bg-neutral-600'
                  }`} />
                  {selectedIssue.status}
                </span>
                <span className="flex items-center gap-1 font-bold text-terminal-accent bg-terminal-accent/10 border border-terminal-accent/20 px-1.5 py-0.5 rounded text-[8px]">
                  ▲ {selectedIssue.votes} VERIFICATIONS
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
