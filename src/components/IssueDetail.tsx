import React, { useState, useEffect } from 'react';
import { 
  X, 
  MapPin, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  MessageSquare, 
  User, 
  ThumbsUp, 
  Shield, 
  Play, 
  Loader2, 
  Wrench, 
  Info,
  Calendar
} from 'lucide-react';
import { motion } from 'motion/react';
import { Issue, PlanStep, Comment } from '../types';

interface IssueDetailProps {
  issue: Issue;
  onClose: () => void;
  onVote: (id: string) => void;
  onAddComment: (id: string, user: string, text: string) => void;
  onUpdateStatus?: (id: string, status: 'reported' | 'verified' | 'in_progress' | 'resolved') => void;
}

export default function IssueDetail({
  issue,
  onClose,
  onVote,
  onAddComment,
  onUpdateStatus
}: IssueDetailProps) {
  const [commentText, setCommentText] = useState('');
  const [commentUser, setCommentUser] = useState('');
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [solutionPlan, setSolutionPlan] = useState<PlanStep[]>(issue.aiResolutionPlan || []);
  const [planError, setPlanError] = useState<string | null>(null);

  // Synchronize solution plan when the issue changes
  useEffect(() => {
    setSolutionPlan(issue.aiResolutionPlan || []);
    setPlanError(null);
  }, [issue]);

  const handleVoteClick = () => {
    onVote(issue.id);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const user = commentUser.trim() || "Anonymous Hero";
    onAddComment(issue.id, user, commentText.trim());
    setCommentText('');
  };

  // Generate an AI Resolution Plan on-demand
  const handleGeneratePlan = async () => {
    setIsGeneratingPlan(true);
    setPlanError(null);
    try {
      const response = await fetch(`/api/issues/${issue.id}/solution-plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) {
        throw new Error("Failed to generate solution plan");
      }
      const json = await response.json();
      if (json.status === "success" && json.data) {
        setSolutionPlan(json.data);
      } else {
        throw new Error(json.error || "Failed plan");
      }
    } catch (err) {
      console.error(err);
      setPlanError("Failed to trigger Gemini API. Using fallback neighborhood repair outline.");
      
      // Fallback
      setSolutionPlan([
        { step: 1, title: "Official Safety Barricading", description: "Set up security indicators and safety lanes surrounding the hazard area.", owner: "Municipal Agency" },
        { step: 2, title: "Dispatched Labor Team", description: "Public health crews schedule concrete mixers, wiring systems, or waste loaders.", owner: "Municipal Agency" },
        { step: 3, title: "Post-Repair Signoff", description: "Inspectors verify and sign off, opening the location fully to citizens.", owner: "Joint Effort" }
      ]);
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'resolved': return 'bg-green-950/80 text-green-400 border-green-500/40';
      case 'in_progress': return 'bg-blue-950/80 text-blue-400 border-blue-500/40';
      case 'verified': return 'bg-terminal-accent/20 text-terminal-accent border-terminal-accent/40';
      default: return 'bg-terminal-border/80 text-terminal-ink/80 border border-terminal-border';
    }
  };

  const getUrgencyBadge = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'bg-red-950/80 text-red-400 border border-red-500/40';
      case 'high': return 'bg-orange-950/80 text-orange-400 border border-orange-500/40';
      case 'medium': return 'bg-amber-950/80 text-amber-400 border border-amber-500/40';
      default: return 'bg-blue-950/80 text-blue-400 border border-blue-500/40';
    }
  };

  const alreadyVoted = issue.votedUsers.includes("current-user");

  return (
    <div id="issue-detail-drawer" className="bg-terminal-bg rounded border border-terminal-border overflow-hidden flex flex-col h-full max-h-[800px] text-terminal-ink">
      {/* Header Image Frame */}
      <div className="relative h-48 bg-terminal-border/20 flex-shrink-0 border-b border-terminal-border">
        <img 
          src={issue.imageUrl || "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=600&q=80"} 
          alt={issue.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover" 
        />
        <div className="absolute inset-0 bg-gradient-to-t from-terminal-bg via-terminal-bg/30 to-transparent" />
        
        {/* Controls */}
        <button
          id="close-drawer-btn"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded bg-terminal-bg/80 hover:bg-terminal-bg backdrop-blur-md text-terminal-ink border border-terminal-border hover:scale-105 transition-all"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="absolute top-4 left-4 flex gap-1.5">
          <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider ${getUrgencyBadge(issue.urgency)}`}>
            {issue.urgency}
          </span>
          <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider border ${getStatusStyle(issue.status)}`}>
            {issue.status}
          </span>
        </div>

        {/* Floating title in image */}
        <div className="absolute bottom-4 left-4 right-4 z-10">
          <h2 className="text-sm font-syne font-extrabold text-white line-clamp-2 leading-snug tracking-tight uppercase">
            {issue.title}
          </h2>
          <div className="flex items-center gap-3 mt-1.5 text-[9px] text-slate-300 font-mono">
            <span className="flex items-center gap-1"><User className="w-3 h-3 text-terminal-accent" /> {issue.reportedBy}</span>
            <span className="flex items-center gap-1"><Clock className="w-3 h-3 text-terminal-accent" /> {formatDate(issue.createdAt)}</span>
          </div>
        </div>
      </div>

      {/* Main Drawer Body Scrollable */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        
        {/* Details Section */}
        <div className="space-y-2">
          <span className="text-[9px] font-mono font-bold tracking-widest text-terminal-accent uppercase bg-terminal-accent/10 px-2.5 py-1 rounded border border-terminal-accent/20 inline-block">
            {issue.category}
          </span>
          <p className="text-xs text-terminal-ink/80 leading-relaxed font-sans">{issue.description}</p>
        </div>

        {/* Verification & Impact Actions Panel */}
        <div className="grid grid-cols-2 gap-3 p-3 bg-terminal-border/20 border border-terminal-border rounded">
          <button
            id={`vote-button-${issue.id}`}
            onClick={handleVoteClick}
            className={`py-2 px-3 rounded text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all border ${
              alreadyVoted 
                ? 'bg-terminal-accent text-terminal-bg border-terminal-accent' 
                : 'bg-terminal-bg hover:bg-terminal-border/40 text-terminal-accent border-terminal-accent/40'
            }`}
          >
            <ThumbsUp className={`w-4 h-4 ${alreadyVoted ? 'fill-terminal-bg text-terminal-bg' : 'text-terminal-accent'}`} />
            <span>{alreadyVoted ? 'VERIFIED!' : 'VERIFY_HAZARD'}</span>
            <span className={`text-[10px] ml-1 px-1.5 py-0.5 rounded-full font-mono ${alreadyVoted ? 'bg-terminal-accent/20 text-terminal-bg font-extrabold' : 'bg-terminal-accent/10 text-terminal-accent'}`}>
              {issue.votes}
            </span>
          </button>

          {/* Quick status cycle for user-collaboration demo */}
          {onUpdateStatus && (
            <div className="flex flex-col">
              <select
                id={`status-select-${issue.id}`}
                value={issue.status}
                onChange={(e) => onUpdateStatus(issue.id, e.target.value as any)}
                className="w-full h-full bg-terminal-bg hover:bg-terminal-border/40 text-terminal-ink border border-terminal-border rounded text-xs font-mono font-bold uppercase px-2 outline-none cursor-pointer transition-all"
              >
                <option value="reported" className="bg-terminal-bg text-terminal-ink">Mark Reported</option>
                <option value="verified" className="bg-terminal-bg text-terminal-ink">Mark Verified</option>
                <option value="in_progress" className="bg-terminal-bg text-terminal-ink">Mark In-Progress</option>
                <option value="resolved" className="bg-terminal-bg text-terminal-ink">Mark Resolved ✓</option>
              </select>
            </div>
          )}
        </div>

        {/* AI Assessment Panel */}
        {issue.aiAnalysis && (
          <div className="border border-terminal-accent/20 bg-terminal-accent/5 p-4 rounded space-y-3">
            <h3 className="text-xs font-syne font-bold text-terminal-accent flex items-center gap-1 uppercase tracking-widest">
              <Shield className="w-3.5 h-3.5 text-terminal-accent animate-pulse" />
              AI Hazard Insight
            </h3>

            <p className="text-[11px] text-terminal-ink leading-relaxed font-sans">
              <span className="font-bold text-terminal-accent">COMMUNITY_SAFETY_ALERT: </span>
              {issue.aiAnalysis.communityImpact}
            </p>

            <div className="space-y-1.5 pt-1 font-mono text-[11px]">
              <span className="font-bold text-terminal-accent block uppercase tracking-wider">CITIZEN_CAUTION_TIPS:</span>
              <ul className="list-disc pl-4 space-y-0.5 text-terminal-ink/80 font-sans">
                {issue.aiAnalysis.safetyTips.map((tip, idx) => (
                  <li key={idx}>{tip}</li>
                ))}
              </ul>
            </div>

            <div className="pt-2 border-t border-terminal-border flex items-center justify-between text-[11px] font-mono">
              <span className="text-terminal-ink/60 uppercase tracking-wider">ASSIGNED_DEPT:</span>
              <span className="font-semibold text-terminal-ink font-mono bg-terminal-border/40 px-2 py-0.5 rounded border border-terminal-border">{issue.aiAnalysis.suggestedDepartment}</span>
            </div>
          </div>
        )}

        {/* Community Collaboration & AI Resolution Plan */}
        <div className="border border-terminal-border p-4 rounded space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-syne font-bold text-terminal-ink flex items-center gap-1 uppercase tracking-widest">
              <Wrench className="w-3.5 h-3.5 text-terminal-accent" />
              AI_RESOLUTION_PLAN
            </h3>
            {solutionPlan.length === 0 && (
              <button
                id="generate-plan-btn"
                onClick={handleGeneratePlan}
                disabled={isGeneratingPlan}
                className="text-[10px] bg-terminal-accent/10 hover:bg-terminal-accent/20 text-terminal-accent border border-terminal-accent/30 font-mono font-bold px-2.5 py-1 rounded flex items-center gap-1 transition-all uppercase"
              >
                {isGeneratingPlan ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Play className="w-2.5 h-2.5 fill-terminal-accent text-terminal-accent" />
                )}
                <span>Generate Plan</span>
              </button>
            )}
          </div>

          {planError && (
            <p className="text-[9px] text-amber-500 bg-amber-950/40 p-2 rounded border border-amber-500/30 flex items-center gap-1 font-mono">
              <Info className="w-3 h-3" /> {planError}
            </p>
          )}

          {solutionPlan.length > 0 ? (
            <div className="space-y-3 pt-1">
              {solutionPlan.map((step) => (
                <div key={step.step} className="flex gap-3 relative group">
                  {/* Step Connector Line */}
                  {step.step < solutionPlan.length && (
                    <span className="absolute left-[9px] top-6 bottom-[-15px] w-[2px] bg-terminal-border group-hover:bg-terminal-accent/40 transition-colors" />
                  )}

                  {/* Circle number */}
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold font-mono flex-shrink-0 border transition-all ${
                    step.owner === 'Citizen Volunteers' 
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-400' 
                      : step.owner === 'Municipal Agency' 
                      ? 'bg-blue-950/30 border-blue-500/40 text-blue-400' 
                      : 'bg-terminal-accent/10 border-terminal-accent/30 text-terminal-accent'
                  }`}>
                    {step.step}
                  </div>

                  {/* Plan Step Details */}
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-bold text-terminal-ink">{step.title}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold font-mono ${
                        step.owner === 'Citizen Volunteers' 
                          ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-500/30' 
                          : step.owner === 'Municipal Agency' 
                          ? 'bg-blue-950/50 text-blue-400 border border-blue-500/30' 
                          : 'bg-terminal-accent/10 text-terminal-accent border border-terminal-accent/20'
                      }`}>
                        {step.owner}
                      </span>
                    </div>
                    <p className="text-[10px] text-terminal-ink/60 leading-normal">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[10px] text-terminal-ink/40 italic font-mono uppercase">No collaborative resolution plan generated yet. Hit &quot;Generate Plan&quot; to prompt Gemini.</p>
          )}
        </div>

        {/* Comments Section */}
        <div className="space-y-3 pt-2">
          <h3 className="text-xs font-syne font-bold text-terminal-ink flex items-center gap-1.5 uppercase tracking-widest">
            <MessageSquare className="w-3.5 h-3.5 text-terminal-accent" />
            Community Coordination ({issue.comments.length})
          </h3>

          {/* Form to post comment */}
          <form id="comment-add-form" onSubmit={handleCommentSubmit} className="space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <input
                id="comment-user-input"
                type="text"
                placeholder="Your Name"
                value={commentUser}
                onChange={(e) => setCommentUser(e.target.value)}
                className="col-span-1 px-2.5 py-1.5 bg-terminal-border/40 border border-terminal-border text-terminal-ink rounded text-[11px] outline-none focus:bg-terminal-bg focus:border-terminal-accent font-mono placeholder:text-terminal-ink/40"
              />
              <input
                id="comment-text-input"
                type="text"
                placeholder="Share clean-up coordination or municipal updates..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                required
                className="col-span-2 px-2.5 py-1.5 bg-terminal-border/40 border border-terminal-border text-terminal-ink rounded text-[11px] outline-none focus:bg-terminal-bg focus:border-terminal-accent font-mono placeholder:text-terminal-ink/40"
              />
            </div>
            <div className="flex justify-end">
              <button
                id="comment-submit-btn"
                type="submit"
                className="px-3.5 py-1 bg-terminal-accent hover:bg-terminal-accent/90 text-terminal-bg text-[10px] font-mono font-bold rounded transition-all uppercase"
              >
                Post Update
              </button>
            </div>
          </form>

          {/* Comment List */}
          <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
            {issue.comments.length > 0 ? (
              issue.comments.map((comment) => (
                <div 
                  key={comment.id} 
                  className={`p-2.5 rounded border text-[11px] space-y-1 ${
                    comment.isOfficial 
                      ? 'bg-blue-950/20 border-blue-500/30 text-blue-300' 
                      : 'bg-terminal-border/20 border-terminal-border text-terminal-ink'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold flex items-center gap-1">
                      {comment.isOfficial && <Shield className="w-3 h-3 text-blue-400" />}
                      {comment.user} 
                      {comment.isOfficial && <span className="text-[8px] bg-blue-950/40 border border-blue-500/30 px-1 rounded text-blue-400 font-bold font-mono">OFFICIAL</span>}
                    </span>
                    <span className="text-[9px] text-terminal-ink/40 font-mono flex items-center gap-0.5">
                      <Calendar className="w-2.5 h-2.5" />
                      {formatDate(comment.createdAt)}
                    </span>
                  </div>
                  <p className="leading-relaxed text-terminal-ink/80">{comment.text}</p>
                </div>
              ))
            ) : (
              <p className="text-[10px] text-terminal-ink/40 italic text-center py-2 uppercase font-mono">No comments yet. Start the coordination!</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
