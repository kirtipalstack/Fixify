import React from 'react';
import { 
  Award, 
  Trophy, 
  CheckCircle, 
  Sparkles, 
  Flame, 
  ShieldAlert, 
  BookOpen, 
  UserCheck,
  Star
} from 'lucide-react';
import { motion } from 'motion/react';
import { UserProfile } from '../types';

interface LeaderboardProps {
  userProfile: UserProfile;
}

const COMMUNITY_HEROES = [
  { rank: 1, name: "Marcus Brody", score: 1450, level: "Chamber Marshal", badges: ["Veteran Spotter", "Fast Fixer", "Public Eye"] },
  { rank: 2, name: "Sarah Jenkins", score: 980, level: "Civic Centurion", badges: ["Spotter Elite", "Pavement Watch"] },
  { rank: 3, name: "Tomás Perez", score: 850, level: "Neighborhood Guide", badges: ["Park Sentinel", "Coordinating Lead"] },
  { rank: 4, name: "Clara Finch", score: 620, level: "Local Guardian", badges: ["Verification Lead", "Active Neighbor"] },
];

export default function Leaderboard({ userProfile }: LeaderboardProps) {

  const getBadgeIcon = (badgeName: string) => {
    switch (badgeName) {
      case "Eagle Eye": return <Star className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400/20" />;
      case "Civic Shield": return <UserCheck className="w-3.5 h-3.5 text-blue-400" />;
      case "Plan Architect": return <Sparkles className="w-3.5 h-3.5 text-terminal-accent" />;
      case "Active Neighbor": return <Flame className="w-3.5 h-3.5 text-orange-400" />;
      default: return <Award className="w-3.5 h-3.5 text-terminal-ink/60" />;
    }
  };

  return (
    <div id="gamification-leaderboard-root" className="grid grid-cols-1 md:grid-cols-3 gap-6">
      
      {/* Column 1 & 2: User Status and Engagement Information */}
      <div className="md:col-span-2 space-y-6">
        
        {/* User Community ID Card */}
        <div className="bg-terminal-bg rounded border-2 border-terminal-accent/30 text-terminal-ink p-6 shadow-md relative overflow-hidden flex flex-col justify-between min-h-[220px]">
          <span className="absolute -right-12 -top-12 w-44 h-44 rounded-full bg-terminal-accent/5 blur-lg pointer-events-none" />
          <span className="absolute right-1/4 bottom-0 w-32 h-32 rounded-full bg-terminal-accent/5 blur-xl pointer-events-none" />

          {/* Card Top */}
          <div className="flex items-start justify-between z-10">
            <div className="space-y-1">
              <span className="text-[9px] font-mono font-bold tracking-widest text-terminal-accent uppercase bg-terminal-accent/10 px-2 py-0.5 rounded border border-terminal-accent/20">
                OFFICIAL CITIZEN COPT-ID
              </span>
              <h2 className="text-xl font-syne font-black tracking-tight mt-1.5 uppercase">{userProfile.name}</h2>
              <p className="text-xs font-mono text-terminal-ink/60 italic">{userProfile.level}</p>
            </div>
            
            <div className="flex flex-col items-end">
              <span className="text-[9px] text-terminal-ink/40 uppercase font-bold font-mono">HERO_SCORE</span>
              <span className="text-3xl font-black text-terminal-accent font-mono">{userProfile.heroScore} <span className="text-xs text-terminal-ink/60">PTS</span></span>
            </div>
          </div>

          {/* Badges / Awards Shelf */}
          <div className="space-y-2 pt-4 border-t border-terminal-border mt-4 z-10">
            <span className="text-[9px] font-mono font-bold text-terminal-ink/50 uppercase tracking-widest block">UNLOCKED_BADGES ({userProfile.badges.length})</span>
            <div className="flex flex-wrap gap-2">
              {userProfile.badges.map((badge, idx) => (
                <div key={idx} className="bg-terminal-border/40 hover:bg-terminal-accent/10 backdrop-blur-md px-2.5 py-1 rounded border border-terminal-border flex items-center gap-1.5 transition-all text-[11px] font-mono font-bold text-terminal-ink">
                  {getBadgeIcon(badge)}
                  <span>{badge}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 gap-4 mt-4 pt-3 border-t border-terminal-border/40 text-xs text-terminal-ink/80 z-10">
            <div>
              <span className="block text-[9px] text-terminal-ink/40 uppercase font-bold font-mono">FILED_HAZARDS</span>
              <span className="text-sm font-black text-terminal-ink font-mono">{userProfile.reportedCount} REPORTS</span>
            </div>
            <div>
              <span className="block text-[9px] text-terminal-ink/40 uppercase font-bold font-mono">VERIFICATIONS_CAST</span>
              <span className="text-sm font-black text-terminal-ink font-mono">{userProfile.verifiedCount} VOTES</span>
            </div>
          </div>
        </div>

        {/* How to Accumulate Points Guide */}
        <div className="bg-terminal-bg border border-terminal-border p-5 rounded space-y-4">
          <h3 className="text-xs font-syne font-bold text-terminal-ink uppercase tracking-widest flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-terminal-accent" />
            Civic Contribution Rewards Blueprint
          </h3>
          <p className="text-xs text-terminal-ink/60 font-sans">Every action you perform resolves local dangers and increments your ranking in the district database.</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-terminal-border/20 border border-terminal-border rounded">
              <span className="w-10 h-10 rounded bg-terminal-accent/10 border border-terminal-accent/30 text-terminal-accent font-black flex items-center justify-center font-mono text-sm">+100</span>
              <div className="space-y-0.5 text-xs">
                <span className="font-bold text-terminal-ink block">File Verified Report</span>
                <span className="text-terminal-ink/60 text-[11px]">Drop map pin and write description.</span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-terminal-border/20 border border-terminal-border rounded">
              <span className="w-10 h-10 rounded bg-terminal-accent/10 border border-terminal-accent/30 text-terminal-accent font-black flex items-center justify-center font-mono text-sm">+25</span>
              <div className="space-y-0.5 text-xs">
                <span className="font-bold text-terminal-ink block">Verify Other Reports</span>
                <span className="text-terminal-ink/60 text-[11px]">Vote on active pins to validate safety.</span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-terminal-border/20 border border-terminal-border rounded">
              <span className="w-10 h-10 rounded bg-terminal-accent/10 border border-terminal-accent/30 text-terminal-accent font-black flex items-center justify-center font-mono text-sm">+50</span>
              <div className="space-y-0.5 text-xs">
                <span className="font-bold text-terminal-ink block">AI Resolution Drafting</span>
                <span className="text-terminal-ink/60 text-[11px]">Trigger Gemini to build action plans.</span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-terminal-border/20 border border-terminal-border rounded">
              <span className="w-10 h-10 rounded bg-terminal-accent/10 border border-terminal-accent/30 text-terminal-accent font-black flex items-center justify-center font-mono text-sm">+10</span>
              <div className="space-y-0.5 text-xs">
                <span className="font-bold text-terminal-ink block">Coordinating Comment</span>
                <span className="text-terminal-ink/60 text-[11px]">Suggest clean-up meets or updates.</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Column 3: Regional Leaderboard */}
      <div className="bg-terminal-bg border border-terminal-border p-5 rounded space-y-4">
        <div className="space-y-0.5">
          <h3 className="text-xs font-syne font-bold text-terminal-ink uppercase tracking-widest flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-terminal-accent" />
            District Registry Leaders
          </h3>
          <p className="text-[10px] text-terminal-ink/40 uppercase font-mono tracking-wider">Scoreboard of active neighborhood spotters.</p>
        </div>

        <div className="space-y-3">
          {COMMUNITY_HEROES.map((hero) => (
            <div key={hero.rank} className="flex items-center justify-between p-3 border border-terminal-border bg-terminal-border/10 rounded">
              <div className="flex items-center gap-3">
                <span className={`w-6 h-6 rounded text-xs font-bold flex items-center justify-center font-mono border ${
                  hero.rank === 1 ? 'bg-amber-950/40 text-amber-400 border-amber-500/30' :
                  hero.rank === 2 ? 'bg-slate-900 text-slate-400 border-slate-700' :
                  hero.rank === 3 ? 'bg-orange-950/40 text-orange-400 border-orange-500/30' :
                  'bg-terminal-bg text-terminal-ink/40 border-terminal-border'
                }`}>
                  {hero.rank}
                </span>

                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-terminal-ink block leading-none">{hero.name}</span>
                  <span className="text-[9px] text-terminal-ink/40 font-mono italic block">{hero.level}</span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-black text-terminal-accent font-mono block leading-none">{hero.score}</span>
                <span className="text-[8px] text-terminal-ink/40 uppercase font-bold font-mono block">PTS</span>
              </div>
            </div>
          ))}

          {/* Current user inline listing */}
          <div className="p-3 border border-terminal-accent/30 bg-terminal-accent/5 rounded flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-6 h-6 rounded bg-terminal-accent text-terminal-bg font-black text-xs flex items-center justify-center font-mono">
                5
              </span>
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-terminal-ink block leading-none">{userProfile.name} (You)</span>
                <span className="text-[9px] text-terminal-accent font-mono italic block leading-none">{userProfile.level}</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-black text-terminal-accent font-mono block leading-none">{userProfile.heroScore}</span>
              <span className="text-[8px] text-terminal-accent/70 uppercase font-bold font-mono block leading-none">PTS</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
