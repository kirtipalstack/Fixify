import React, { useState, useRef } from 'react';
import { 
  Camera, 
  Sparkles, 
  Loader2, 
  CheckCircle, 
  AlertCircle, 
  MapPin, 
  User, 
  FileText,
  HelpCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { AIAnalysis } from '../types';

interface ReportFormProps {
  location: { x: number; y: number } | null;
  onSubmit: (data: {
    title: string;
    description: string;
    category: string;
    reportedBy: string;
    mapX: number;
    mapY: number;
    imageUrl?: string;
    aiAnalysis?: AIAnalysis & { urgency: 'low' | 'medium' | 'high' | 'critical' };
  }) => void;
  onCancel: () => void;
}

const PRESET_PHOTOS = [
  { id: 'pothole', label: 'Pothole Hazard', url: 'https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=600&q=80', tag: 'Roads & Sidewalks' },
  { id: 'streetlight', label: 'Dark Street Light', url: 'https://images.unsplash.com/photo-1509024644558-2f56ce76c0fc?auto=format&fit=crop&w=600&q=80', tag: 'Public Lighting' },
  { id: 'water', label: 'Burst Water Pipe', url: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=600&q=80', tag: 'Water & Utilities' },
  { id: 'dumping', label: 'Trash Pileup', url: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80', tag: 'Waste Management' },
  { id: 'park', label: 'Damaged Playground', url: 'https://images.unsplash.com/photo-1596464716127-f2a82984de30?auto=format&fit=crop&w=600&q=80', tag: 'Parks & Public Spaces' },
];

export default function ReportForm({ location, onSubmit, onCancel }: ReportFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [reportedBy, setReportedBy] = useState('');
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string>('');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<(AIAnalysis & { urgency: 'low' | 'medium' | 'high' | 'critical' }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // AI-Powered Categorization and Hazard Assessment
  const handleAICategorize = async () => {
    if (!description.trim()) {
      setError("Please describe the issue in detail so the AI can analyze it properly.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      const response = await fetch('/api/categorize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description,
          imageDescription: PRESET_PHOTOS.find(p => p.url === selectedPhotoUrl)?.label || "Uploaded photo"
        })
      });

      if (!response.ok) {
        throw new Error("Failed to reach categorization API");
      }

      const json = await response.json();
      if (json.status === "success" && json.data) {
        const data = json.data;
        setAiResult(data);
        setCategory(data.category);
        
        // Pick preset photo matching category if none is selected
        if (!selectedPhotoUrl) {
          const matchedPreset = PRESET_PHOTOS.find(p => p.tag === data.category);
          if (matchedPreset) {
            setSelectedPhotoUrl(matchedPreset.url);
          }
        }
      } else {
        throw new Error(json.error || "Analysis error");
      }
    } catch (err: any) {
      console.error(err);
      setError("AI model analysis timed out or could not complete. Using fallback rules.");
      
      // Local fallback categorization
      const descLower = description.toLowerCase();
      let matchedCategory = "Roads & Sidewalks";
      let matchedUrgency: 'low' | 'medium' | 'high' | 'critical' = "medium";
      let suggestedDept = "Department of Transportation";

      if (descLower.includes("water") || descLower.includes("pipe") || descLower.includes("leak") || descLower.includes("drain")) {
        matchedCategory = "Water & Utilities";
        suggestedDept = "Water & Sewer Bureau";
      } else if (descLower.includes("light") || descLower.includes("bulb") || descLower.includes("dark") || descLower.includes("electricity")) {
        matchedCategory = "Public Lighting";
        suggestedDept = "Municipal Lighting Department";
      } else if (descLower.includes("trash") || descLower.includes("waste") || descLower.includes("dump") || descLower.includes("garbage")) {
        matchedCategory = "Waste Management";
        suggestedDept = "Environmental Health & Sanitation";
      } else if (descLower.includes("park") || descLower.includes("tree") || descLower.includes("playground") || descLower.includes("branch")) {
        matchedCategory = "Parks & Public Spaces";
        suggestedDept = "Parks & Recreation Management";
      } else if (descLower.includes("sign") || descLower.includes("signal") || descLower.includes("traffic") || descLower.includes("crosswalk") || descLower.includes("speed")) {
        matchedCategory = "Traffic & Signs";
        suggestedDept = "Traffic Operations & Signals division";
      } else if (descLower.includes("ramp") || descLower.includes("wheelchair") || descLower.includes("elderly") || descLower.includes("access") || descLower.includes("barrier")) {
        matchedCategory = "Safety & Accessibility";
        suggestedDept = "Office of Civil Rights & Civic Accessibility";
      }

      if (descLower.includes("severe") || descLower.includes("danger") || descLower.includes("critical") || descLower.includes("emergency")) {
        matchedUrgency = "critical";
      } else if (descLower.includes("major") || descLower.includes("high") || descLower.includes("broken")) {
        matchedUrgency = "high";
      }

      const dummyAI: any = {
        category: matchedCategory,
        urgency: matchedUrgency,
        tags: ["Community safety", matchedCategory.split(" ")[0]],
        communityImpact: "Potential localized access interruption and community safety hazard.",
        safetyTips: ["Stay cautious around this area.", "Alert neighboring households."],
        suggestedDepartment: suggestedDept
      };

      setAiResult(dummyAI);
      setCategory(matchedCategory);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Handle local image upload simulation
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const url = event.target.result as string;
          setCustomPhotoUrl(url);
          setSelectedPhotoUrl(url);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = () => {
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          const url = event.target.result as string;
          setCustomPhotoUrl(url);
          setSelectedPhotoUrl(url);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !category) {
      setError("Title, description, and category are required to file a report.");
      return;
    }

    onSubmit({
      title,
      description,
      category,
      reportedBy: reportedBy.trim() || "Anonymous Hero",
      mapX: location ? location.x : 50,
      mapY: location ? location.y : 50,
      imageUrl: selectedPhotoUrl || PRESET_PHOTOS[0].url,
      aiAnalysis: aiResult || undefined
    });
  };

  return (
    <form id="report-issue-form" onSubmit={handleSubmit} className="bg-terminal-bg rounded border border-terminal-border p-6 space-y-6 text-terminal-ink">
      <div className="flex items-center justify-between border-b border-terminal-border pb-4">
        <div>
          <h2 className="text-lg font-syne font-bold text-terminal-ink tracking-tight flex items-center gap-1.5 uppercase">
            <span className="p-1 rounded bg-terminal-accent text-terminal-bg">
              <Camera className="w-5 h-5" />
            </span>
            Report Local Hazard
          </h2>
          <p className="text-xs text-terminal-ink/60 mt-1">Submit neighborhood issues and activate intelligent AI triage.</p>
        </div>
        {location && (
          <div className="bg-terminal-accent/10 border border-terminal-accent/20 px-2.5 py-1 rounded text-[11px] font-mono font-bold text-terminal-accent flex items-center gap-1 uppercase">
            <MapPin className="w-3.5 h-3.5" />
            COORDS: {location.x}%, {location.y}%
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-950/40 text-red-400 text-xs rounded border border-red-500/30 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Grid Layout for Forms */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Side: Descriptions */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-mono font-bold text-terminal-accent mb-1.5 flex items-center gap-1 uppercase tracking-wider">
              <User className="w-3.5 h-3.5 text-terminal-accent" /> REPORTER_NAME
            </label>
            <input
              id="reporter-name-input"
              type="text"
              placeholder="e.g. Jane Foster (or leave blank for Anonymous)"
              value={reportedBy}
              onChange={(e) => setReportedBy(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-terminal-border/40 border border-terminal-border rounded text-xs text-terminal-ink focus:border-terminal-accent focus:bg-terminal-bg outline-none transition-all placeholder:text-terminal-ink/40 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-mono font-bold text-terminal-accent mb-1.5 flex items-center gap-1 uppercase tracking-wider">
              <FileText className="w-3.5 h-3.5 text-terminal-accent" /> ISSUE_TITLE
            </label>
            <input
              id="issue-title-input"
              type="text"
              placeholder="e.g. Deep Pothole outside bakery"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-terminal-border/40 border border-terminal-border rounded text-xs text-terminal-ink focus:border-terminal-accent focus:bg-terminal-bg outline-none transition-all placeholder:text-terminal-ink/40 font-mono"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-mono font-bold text-terminal-accent flex items-center gap-1 uppercase tracking-wider">
                DESCRIPTION_OF_HAZARD
              </label>
              <button
                id="ai-categorize-btn"
                type="button"
                onClick={handleAICategorize}
                disabled={isAnalyzing || !description.trim()}
                className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded border transition-all ${
                  description.trim() 
                    ? 'bg-terminal-accent/10 text-terminal-accent border-terminal-accent/30 hover:bg-terminal-accent/20 hover:scale-[1.02]' 
                    : 'bg-terminal-border/20 text-terminal-ink/40 border-terminal-border/40 cursor-not-allowed'
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" />
                    AI_ANALYZING...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3 text-terminal-accent animate-pulse" />
                    AI_TRIAGE
                  </>
                )}
              </button>
            </div>
            <textarea
              id="issue-description-input"
              rows={4}
              placeholder="Describe the problem in detail. For example, specify exactly where it is, how it is affecting pedestrian or vehicular safety..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-terminal-border/40 border border-terminal-border rounded text-xs text-terminal-ink focus:border-terminal-accent focus:bg-terminal-bg outline-none transition-all placeholder:text-terminal-ink/40 leading-relaxed font-mono resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono font-bold text-terminal-accent mb-1.5 uppercase tracking-wider">
              CATEGORY
            </label>
            <select
              id="category-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 bg-terminal-border/40 border border-terminal-border rounded text-xs text-terminal-ink focus:border-terminal-accent focus:bg-terminal-bg outline-none transition-all font-mono"
            >
              <option value="" disabled className="bg-terminal-bg text-terminal-ink/60">-- Select Category or Use AI --</option>
              <option value="Roads & Sidewalks" className="bg-terminal-bg text-terminal-ink">Roads & Sidewalks</option>
              <option value="Water & Utilities" className="bg-terminal-bg text-terminal-ink">Water & Utilities</option>
              <option value="Public Lighting" className="bg-terminal-bg text-terminal-ink">Public Lighting</option>
              <option value="Waste Management" className="bg-terminal-bg text-terminal-ink">Waste Management</option>
              <option value="Parks & Public Spaces" className="bg-terminal-bg text-terminal-ink">Parks & Public Spaces</option>
              <option value="Traffic & Signs" className="bg-terminal-bg text-terminal-ink">Traffic & Signs</option>
              <option value="Safety & Accessibility" className="bg-terminal-bg text-terminal-ink">Safety & Accessibility</option>
            </select>
          </div>
        </div>

        {/* Right Side: Visual Evidence Upload */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-mono font-bold text-terminal-accent mb-1.5 uppercase tracking-wider">
              EVIDENCE_FILE
            </label>
            
            {/* Drag and Drop Zone */}
            <div
              id="image-dropzone"
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px] ${
                isDragging 
                  ? 'border-terminal-accent bg-terminal-accent/10' 
                  : selectedPhotoUrl 
                  ? 'border-terminal-border bg-terminal-border/20 hover:bg-terminal-border/30' 
                  : 'border-terminal-border hover:border-terminal-accent bg-terminal-border/10'
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageUpload}
                accept="image/*"
                className="hidden"
              />
              
              {selectedPhotoUrl ? (
                <div className="relative w-full h-[120px] rounded overflow-hidden shadow-xs border border-terminal-border">
                  <img 
                    src={selectedPhotoUrl} 
                    alt="Evidence" 
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover" 
                  />
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                    <Camera className="w-5 h-5 text-terminal-accent animate-pulse" />
                    <span className="text-terminal-ink text-[10px] font-mono font-bold ml-1.5 uppercase">CHANGE_PHOTO</span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="p-2.5 bg-terminal-accent/10 text-terminal-accent rounded mb-2">
                    <Camera className="w-5 h-5" />
                  </div>
                  <p className="text-[11px] font-mono font-bold text-terminal-ink">DRAG_PHOTO_HERE or BROWSE_FILES</p>
                  <p className="text-[9px] text-terminal-ink/40 mt-1 font-mono uppercase">PNG, JPG, or WEBP (MAX 5MB)</p>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono font-bold text-terminal-accent mb-1.5 uppercase tracking-wider">
              SIMULATED_PRESET_PHOTO
            </label>
            <div className="grid grid-cols-5 gap-2">
              {PRESET_PHOTOS.map((preset) => {
                const isSelected = selectedPhotoUrl === preset.url;
                return (
                  <button
                    key={preset.id}
                    id={`preset-photo-${preset.id}`}
                    type="button"
                    onClick={() => {
                      setSelectedPhotoUrl(preset.url);
                      setCustomPhotoUrl('');
                    }}
                    className={`group relative h-11 rounded overflow-hidden border transition-all ${
                      isSelected 
                        ? 'border-terminal-accent ring-2 ring-terminal-accent/20 scale-102' 
                        : 'border-terminal-border hover:border-terminal-accent/50'
                    }`}
                    title={preset.label}
                  >
                    <img 
                      src={preset.url} 
                      alt={preset.label} 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform" 
                    />
                    <div className={`absolute inset-0 flex items-center justify-center bg-terminal-accent/10 ${isSelected ? 'opacity-100' : 'opacity-0'}`}>
                      <span className="text-[8px] bg-terminal-accent text-terminal-bg font-bold p-0.5 rounded-full">✓</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* AI Analysis Feedback Panel */}
      {aiResult && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-terminal-accent/5 border border-terminal-accent/20 rounded space-y-3 font-sans"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-syne font-bold text-terminal-accent flex items-center gap-1 uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5 text-terminal-accent animate-pulse" />
              AI_TRIAGE_ASSESSMENT
            </h3>
            <span className={`px-2 py-0.5 text-[9px] font-mono font-bold rounded uppercase tracking-wider ${
              aiResult.urgency === 'critical' ? 'bg-red-950/40 text-red-400 border border-red-500/30' :
              aiResult.urgency === 'high' ? 'bg-orange-950/40 text-orange-400 border border-orange-500/30' :
              aiResult.urgency === 'medium' ? 'bg-yellow-950/40 text-yellow-400 border border-yellow-500/30' :
              'bg-blue-950/40 text-blue-400 border border-blue-500/30'
            }`}>
              URGENCY: {aiResult.urgency}
            </span>
          </div>

          <p className="text-[11px] text-terminal-ink leading-relaxed">
            <span className="font-bold text-terminal-accent">COMMUNITY_IMPACT: </span>
            {aiResult.communityImpact}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] pt-1 font-mono">
            <div>
              <span className="font-bold text-terminal-accent block mb-1 uppercase tracking-wider">SAFETY_DIRECTIVES:</span>
              <ul className="list-disc pl-4 space-y-0.5 text-terminal-ink/80 font-sans">
                {aiResult.safetyTips.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>
            <div>
              <span className="font-bold text-terminal-accent block mb-1 uppercase tracking-wider">ASSIGNED_DEPT:</span>
              <p className="text-terminal-ink/80 italic bg-terminal-border/20 px-2 py-1.5 rounded border border-terminal-border">{aiResult.suggestedDepartment}</p>
            </div>
          </div>

          {aiResult.tags && aiResult.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1.5 border-t border-terminal-border">
              {aiResult.tags.map((tag, idx) => (
                <span key={idx} className="bg-terminal-border/30 text-terminal-accent border border-terminal-border px-2 py-0.5 rounded-full text-[9px] font-bold font-mono">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Button controls */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-terminal-border">
        <button
          id="report-cancel-btn"
          type="button"
          onClick={onCancel}
          className="px-4 py-2 bg-terminal-border/30 hover:bg-terminal-border/50 text-terminal-ink/70 font-mono font-bold text-xs rounded transition-all uppercase"
        >
          Cancel
        </button>
        <button
          id="report-submit-btn"
          type="submit"
          className="px-5 py-2.5 bg-terminal-accent hover:bg-terminal-accent/90 text-terminal-bg font-mono font-bold text-xs rounded transition-all flex items-center gap-1.5 uppercase"
        >
          <CheckCircle className="w-4 h-4" />
          SUBMIT_REPORT
        </button>
      </div>
    </form>
  );
}
