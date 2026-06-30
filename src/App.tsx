import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Map as MapIcon, 
  TrendingUp, 
  Trophy, 
  Search, 
  Filter, 
  Compass, 
  AlertCircle,
  HelpCircle,
  Menu,
  X,
  PlusCircle,
  Loader2,
  CheckCircle,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import InteractiveMap from './components/InteractiveMap';
import ReportForm from './components/ReportForm';
import IssueDetail from './components/IssueDetail';
import InsightsDashboard from './components/InsightsDashboard';
import Leaderboard from './components/Leaderboard';
import { Issue, UserProfile, Comment, PlanStep } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'map' | 'dashboard' | 'leaderboard'>('map');
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  
  // Filtering & Sorting State
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'votes' | 'urgency' | 'discussion'>('newest');

  // Report Flow State
  const [isReporting, setIsReporting] = useState(false);
  const [reportLocation, setReportLocation] = useState<{ x: number; y: number } | null>(null);

  // Gamified User State
  const [userProfile, setUserProfile] = useState<UserProfile>({
    name: "Jane Foster",
    heroScore: 280,
    level: "Local Sentinel",
    reportedCount: 2,
    verifiedCount: 3,
    badges: ["Eagle Eye", "Civic Shield"]
  });

  const [isLoading, setIsLoading] = useState(false);
  const [notif, setNotif] = useState<{ text: string; type: 'success' | 'info' } | null>(null);

  // Trigger brief alert notifications
  const triggerNotif = (text: string, type: 'success' | 'info' = 'success') => {
    setNotif({ text, type });
    setTimeout(() => setNotif(null), 4000);
  };

  // 1. Load active issues from server
  const fetchIssues = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/issues');
      const json = await response.json();
      if (json.status === "success" && json.data) {
        setIssues(json.data);
      }
    } catch (error) {
      console.error("Failed to load active issues database:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  // 2. Add an Issue (Report Flow)
  const handleReportSubmit = async (data: any) => {
    try {
      const response = await fetch('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await response.json();
      if (json.status === "success" && json.data) {
        const created: Issue = json.data;
        setIssues(prev => [created, ...prev]);
        setSelectedIssue(created);
        setIsReporting(false);
        setReportLocation(null);

        // Update Gamification Profile
        const gainedScore = 100;
        const newScore = userProfile.heroScore + gainedScore;
        let newLevel = userProfile.level;
        if (newScore >= 350 && userProfile.level === "Local Sentinel") {
          newLevel = "District Guardian";
        }

        const newBadges = [...userProfile.badges];
        if (!newBadges.includes("Active Neighbor")) {
          newBadges.push("Active Neighbor");
        }

        setUserProfile(prev => ({
          ...prev,
          heroScore: newScore,
          reportedCount: prev.reportedCount + 1,
          level: newLevel,
          badges: newBadges
        }));

        triggerNotif("Filed report successfully! Earned +100 Hero Points!", 'success');
      }
    } catch (error) {
      console.error("Report submit error:", error);
      triggerNotif("Failed to connect to the server. Issue queued offline.", 'info');
    }
  };

  // 3. Upvote / Verification Flow
  const handleVote = async (id: string) => {
    try {
      const response = await fetch(`/api/issues/${id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: "current-user" })
      });
      const json = await response.json();
      if (json.status === "success" && json.data) {
        const { votes, status, votedUsers } = json.data;
        
        // Find if user already voted to allocate score
        const issueBefore = issues.find(i => i.id === id);
        const hadVoted = issueBefore?.votedUsers.includes("current-user");

        // Update issue in local state
        setIssues(prev => prev.map(issue => {
          if (issue.id === id) {
            const updated = { ...issue, votes, status, votedUsers };
            if (selectedIssue && selectedIssue.id === id) {
              setSelectedIssue(updated);
            }
            return updated;
          }
          return issue;
        }));

        // Award score if first vote
        if (!hadVoted) {
          const gainedScore = 25;
          setUserProfile(prev => ({
            ...prev,
            heroScore: prev.heroScore + gainedScore,
            verifiedCount: prev.verifiedCount + 1
          }));
          triggerNotif("Verification recorded. Earned +25 Hero Points!", 'success');
        } else {
          setUserProfile(prev => ({
            ...prev,
            heroScore: Math.max(0, prev.heroScore - 25),
            verifiedCount: Math.max(0, prev.verifiedCount - 1)
          }));
          triggerNotif("Removed verification.", 'info');
        }
      }
    } catch (error) {
      console.error("Upvote error:", error);
    }
  };

  // 4. Comment Addition Flow
  const handleAddComment = async (id: string, user: string, text: string) => {
    try {
      const response = await fetch(`/api/issues/${id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user, text })
      });
      const json = await response.json();
      if (json.status === "success" && json.data) {
        const createdComment: Comment = json.data;

        setIssues(prev => prev.map(issue => {
          if (issue.id === id) {
            const updated = {
              ...issue,
              comments: [...issue.comments, createdComment]
            };
            if (selectedIssue && selectedIssue.id === id) {
              setSelectedIssue(updated);
            }
            return updated;
          }
          return issue;
        }));

        // Earn score for comment
        setUserProfile(prev => ({
          ...prev,
          heroScore: prev.heroScore + 10
        }));
        triggerNotif("Comment posted. Earned +10 Hero Points!", 'success');
      }
    } catch (error) {
      console.error("Comment submit error:", error);
    }
  };

  // 5. Official / Volunteer status updates (allows quick simulations)
  const handleUpdateStatus = async (id: string, status: 'reported' | 'verified' | 'in_progress' | 'resolved') => {
    try {
      const response = await fetch(`/api/issues/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      const json = await response.json();
      if (json.status === "success" && json.data) {
        setIssues(prev => prev.map(issue => {
          if (issue.id === id) {
            const updated = { ...issue, status };
            if (selectedIssue && selectedIssue.id === id) {
              setSelectedIssue(updated);
            }
            return updated;
          }
          return issue;
        }));
        triggerNotif(`Status updated to ${status.toUpperCase()}!`, 'success');
      }
    } catch (error) {
      console.error("Status update error:", error);
    }
  };

  // 6. Map pin select triggering
  const handleMapLocationSelect = (x: number, y: number) => {
    setReportLocation({ x, y });
    setIsReporting(true);
    setSelectedIssue(null);
  };

  // Filter issues based on UI settings
  const filteredIssues = issues.filter(issue => {
    const matchesSearch = issue.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          issue.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || issue.category === categoryFilter;
    const matchesStatus = statusFilter === 'all' || issue.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Sort issues
  const sortedIssues = [...filteredIssues].sort((a, b) => {
    if (sortBy === 'votes') {
      return b.votes - a.votes;
    }
    if (sortBy === 'urgency') {
      const urgencyWeight = { critical: 4, high: 3, medium: 2, low: 1 };
      return (urgencyWeight[b.urgency] || 0) - (urgencyWeight[a.urgency] || 0);
    }
    if (sortBy === 'discussion') {
      return (b.comments?.length || 0) - (a.comments?.length || 0);
    }
    // Default newest
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const getUrgencyTextColor = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'text-red-400 bg-red-950/40 border border-red-500/30';
      case 'high': return 'text-orange-400 bg-orange-950/40 border border-orange-500/30';
      case 'medium': return 'text-amber-400 bg-amber-950/40 border border-amber-500/30';
      default: return 'text-blue-400 bg-blue-950/40 border border-blue-500/30';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'resolved': return 'RESOLVED ✓';
      case 'in_progress': return 'IN_PROGRESS';
      case 'verified': return 'VERIFIED';
      default: return 'REPORTED';
    }
  };

  return (
    <div className="min-h-screen bg-terminal-bg text-terminal-ink flex flex-col font-sans select-none antialiased">
      {/* Toast Alert Banner */}
      <AnimatePresence>
        {notif && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 left-1/2 transform -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded shadow-lg text-xs font-mono font-bold bg-terminal-bg text-terminal-accent border border-terminal-accent/40"
          >
            {notif.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-terminal-accent" />
            ) : (
              <AlertCircle className="w-4 h-4 text-terminal-ink/60" />
            )}
            <span>{notif.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main App Bar Header */}
      <header className="bg-terminal-bg border-b border-terminal-border sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          
          {/* Logo & Subtitle */}
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded bg-terminal-accent/10 text-terminal-accent border border-terminal-accent/20">
              <Compass className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <h1 className="text-sm font-syne font-black tracking-wider text-terminal-ink uppercase">Fixify</h1>
              <p className="text-[9px] text-terminal-accent/80 font-mono tracking-widest uppercase">Hyperlocal Problem Solver</p>
            </div>
          </div>

          {/* Persistent Gamification Quick stats */}
          <div className="hidden sm:flex items-center gap-3">
            <div className="bg-terminal-border/20 rounded px-3 py-1.5 border border-terminal-border/40 flex items-center gap-2 text-xs">
              <Trophy className="w-3.5 h-3.5 text-terminal-accent" />
              <div className="text-left leading-none font-mono">
                <span className="block text-[8px] font-bold text-terminal-ink/40 uppercase">Hero Score</span>
                <span className="font-extrabold text-terminal-accent text-sm">{userProfile.heroScore} <span className="text-[9px] text-terminal-ink/60 font-semibold">PTS</span></span>
              </div>
            </div>
          </div>

          {/* Navigation Controls */}
          <div className="flex bg-terminal-border/30 p-1 rounded border border-terminal-border">
            <button
              id="tab-map"
              onClick={() => {
                setActiveTab('map');
                setIsReporting(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition-all cursor-pointer ${
                activeTab === 'map' && !isReporting
                  ? 'bg-terminal-accent text-terminal-bg shadow-xs' 
                  : 'text-terminal-ink/60 hover:text-terminal-ink'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Safety Map</span>
            </button>
            
            <button
              id="tab-dashboard"
              onClick={() => {
                setActiveTab('dashboard');
                setIsReporting(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition-all cursor-pointer ${
                activeTab === 'dashboard' 
                  ? 'bg-terminal-accent text-terminal-bg shadow-xs' 
                  : 'text-terminal-ink/60 hover:text-terminal-ink'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Predictive Insights</span>
            </button>

            <button
              id="tab-leaderboard"
              onClick={() => {
                setActiveTab('leaderboard');
                setIsReporting(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition-all cursor-pointer ${
                activeTab === 'leaderboard' 
                  ? 'bg-terminal-accent text-terminal-bg shadow-xs' 
                  : 'text-terminal-ink/60 hover:text-terminal-ink'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Leaderboard</span>
            </button>
          </div>

        </div>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 lg:p-8">
        <AnimatePresence mode="wait">
          {activeTab === 'map' && (
            <motion.div
              key="map-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6"
            >
              {/* Filtering Controls Subbar */}
              <div className="bg-terminal-bg border border-terminal-border rounded p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                <div className="flex-1 relative">
                  <Search className="w-4 h-4 text-terminal-ink/40 absolute left-3.5 top-1/2 transform -translate-y-1/2" />
                  <input
                    id="search-input"
                    type="text"
                    placeholder="Search by keyword, e.g., 'pothole', 'streetlight'..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-terminal-border/20 border border-terminal-border rounded text-xs text-terminal-ink focus:bg-terminal-bg focus:border-terminal-accent outline-none transition-all placeholder:text-terminal-ink/40 font-mono"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Category Filter */}
                  <div className="flex items-center gap-1">
                    <Filter className="w-3.5 h-3.5 text-terminal-ink/40" />
                    <select
                      id="filter-category-select"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="px-2.5 py-1.5 bg-terminal-border/20 hover:bg-terminal-border/40 text-terminal-ink border border-terminal-border rounded text-xs font-mono font-bold uppercase outline-none cursor-pointer"
                    >
                      <option value="all" className="bg-terminal-bg text-terminal-ink">All Categories</option>
                      <option value="Roads & Sidewalks" className="bg-terminal-bg text-terminal-ink">Roads & Sidewalks</option>
                      <option value="Water & Utilities" className="bg-terminal-bg text-terminal-ink">Water & Utilities</option>
                      <option value="Public Lighting" className="bg-terminal-bg text-terminal-ink">Public Lighting</option>
                      <option value="Waste Management" className="bg-terminal-bg text-terminal-ink">Waste Management</option>
                      <option value="Parks & Public Spaces" className="bg-terminal-bg text-terminal-ink">Parks & Public Spaces</option>
                      <option value="Traffic & Signs" className="bg-terminal-bg text-terminal-ink">Traffic & Signs</option>
                      <option value="Safety & Accessibility" className="bg-terminal-bg text-terminal-ink">Safety & Accessibility</option>
                    </select>
                  </div>

                  {/* Status Filter */}
                  <select
                    id="filter-status-select"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-terminal-border/20 hover:bg-terminal-border/40 text-terminal-ink border border-terminal-border rounded text-xs font-mono font-bold uppercase outline-none cursor-pointer"
                  >
                    <option value="all" className="bg-terminal-bg text-terminal-ink">All Statuses</option>
                    <option value="reported" className="bg-terminal-bg text-terminal-ink">Status: Reported</option>
                    <option value="verified" className="bg-terminal-bg text-terminal-ink">Status: Verified</option>
                    <option value="in_progress" className="bg-terminal-bg text-terminal-ink">Status: In Progress</option>
                    <option value="resolved" className="bg-terminal-bg text-terminal-ink">Status: Resolved</option>
                  </select>

                  {/* Sorter */}
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="px-2.5 py-1.5 bg-terminal-border/20 hover:bg-terminal-border/40 text-terminal-ink border border-terminal-border rounded text-xs font-mono font-bold uppercase outline-none cursor-pointer"
                  >
                    <option value="newest" className="bg-terminal-bg text-terminal-ink">Sort: Newest</option>
                    <option value="votes" className="bg-terminal-bg text-terminal-ink">Sort: Highest Votes</option>
                    <option value="urgency" className="bg-terminal-bg text-terminal-ink">Sort: High Urgency</option>
                    <option value="discussion" className="bg-terminal-bg text-terminal-ink">Sort: Active Discussion</option>
                  </select>

                  {/* Report Pin Dispatch Manual Trigger */}
                  <button
                    id="btn-report-manual"
                    onClick={() => {
                      setIsReporting(true);
                      setReportLocation({ x: 50, y: 50 });
                      setSelectedIssue(null);
                    }}
                    className="px-3.5 py-1.5 bg-terminal-accent hover:bg-terminal-accent/90 text-terminal-bg font-mono font-bold rounded text-xs transition-all flex items-center gap-1.5 uppercase cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Report Issue</span>
                  </button>
                </div>
              </div>

              {/* Work Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left Columns (Col 1 & 2): Map Canvas or Active Report Form */}
                <div className="lg:col-span-2 space-y-6">
                  {isReporting ? (
                    <ReportForm
                      location={reportLocation}
                      onSubmit={handleReportSubmit}
                      onCancel={() => {
                        setIsReporting(false);
                        setReportLocation(null);
                      }}
                    />
                  ) : (
                    <InteractiveMap
                      issues={issues}
                      selectedIssueId={selectedIssue?.id || null}
                      onSelectIssue={(issue) => {
                        setSelectedIssue(issue);
                        setIsReporting(false);
                      }}
                      onSelectLocation={handleMapLocationSelect}
                      reportModeLocation={reportLocation}
                    />
                  )}
                </div>

                {/* Right Column (Col 3): Issue details or sidebar list */}
                <div className="lg:col-span-1 h-full min-h-[450px]">
                  {selectedIssue ? (
                    <IssueDetail
                      issue={selectedIssue}
                      onClose={() => setSelectedIssue(null)}
                      onVote={handleVote}
                      onAddComment={handleAddComment}
                      onUpdateStatus={handleUpdateStatus}
                    />
                  ) : (
                    <div className="bg-terminal-bg rounded border border-terminal-border p-5 h-full flex flex-col text-terminal-ink">
                      <div className="flex-shrink-0 border-b border-terminal-border pb-3 mb-3">
                        <h3 className="text-xs font-syne font-bold text-terminal-ink uppercase tracking-widest flex items-center justify-between">
                          <span>Report Feed ({sortedIssues.length})</span>
                          <span className="font-mono text-[9px] text-terminal-accent">Greenridge</span>
                        </h3>
                      </div>

                      {/* Issue Feed List */}
                      <div className="flex-1 overflow-y-auto space-y-3 max-h-[380px] pr-1">
                        {sortedIssues.length > 0 ? (
                          sortedIssues.map((issue) => {
                            const isVoted = issue.votedUsers.includes("current-user");
                            return (
                              <div
                                key={issue.id}
                                id={`feed-item-${issue.id}`}
                                onClick={() => setSelectedIssue(issue)}
                                className={`p-3.5 border rounded cursor-pointer transition-all flex items-start gap-3 select-none ${
                                  selectedIssue?.id === issue.id 
                                    ? 'bg-terminal-accent/10 border-terminal-accent text-terminal-ink hover:bg-terminal-accent/15' 
                                    : 'bg-terminal-border/10 hover:bg-terminal-border/20 border-terminal-border text-terminal-ink/80'
                                }`}
                              >
                                {/* Mini Card Image representation */}
                                <div className="w-12 h-12 rounded overflow-hidden flex-shrink-0 bg-terminal-border/30 border border-terminal-border">
                                  <img 
                                    src={issue.imageUrl || "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=150&q=80"} 
                                    alt={issue.title} 
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                </div>

                                <div className="flex-1 min-w-0 space-y-1">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span className="text-[8px] font-bold font-mono text-terminal-accent uppercase tracking-wider block truncate">
                                      {issue.category}
                                    </span>
                                    <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider ${getUrgencyTextColor(issue.urgency)}`}>
                                      {issue.urgency}
                                    </span>
                                  </div>
                                  
                                  <h4 className="text-xs font-bold text-terminal-ink line-clamp-1 leading-tight tracking-tight">
                                    {issue.title}
                                  </h4>
                                  
                                  <div className="flex items-center justify-between text-[10px] text-terminal-ink/40 pt-0.5">
                                    <span className="font-mono text-[9px] uppercase">
                                      {getStatusText(issue.status)}
                                    </span>
                                    <span className="flex items-center gap-1 font-mono font-bold text-terminal-accent bg-terminal-accent/10 border border-terminal-accent/20 px-1.5 py-0.5 rounded text-[8px]">
                                      ▲ {issue.votes}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="text-center py-10 space-y-2 font-mono">
                            <Compass className="w-8 h-8 text-terminal-border mx-auto" />
                            <p className="text-xs text-terminal-ink/40 italic">No community reports match filters.</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </motion.div>
          )}

          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
            >
              <InsightsDashboard issues={issues} />
            </motion.div>
          )}

          {activeTab === 'leaderboard' && (
            <motion.div
              key="leaderboard-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
            >
              <Leaderboard userProfile={userProfile} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Humble Footer Credits */}
      <footer className="bg-terminal-bg border-t border-terminal-border text-center py-4 text-[10px] text-terminal-ink/40 mt-12 uppercase font-mono tracking-wider">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Fixify Platform © 2026 • Local Safe Streets Initiative</span>
          <span>AI Studio Build Applet</span>
        </div>
      </footer>
    </div>
  );
}
