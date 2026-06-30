export interface Comment {
  id: string;
  user: string;
  text: string;
  createdAt: string;
  isOfficial?: boolean;
}

export interface AIAnalysis {
  safetyTips: string[];
  communityImpact: string;
  tags: string[];
  suggestedDepartment: string;
}

export interface PlanStep {
  step: number;
  title: string;
  description: string;
  owner: 'Citizen Volunteers' | 'Municipal Agency' | 'Joint Effort';
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'reported' | 'verified' | 'in_progress' | 'resolved';
  urgency: 'low' | 'medium' | 'high' | 'critical';
  latitude: number;
  longitude: number;
  mapX: number; // percentage coordinate 0-100 on our SVG canvas
  mapY: number; // percentage coordinate 0-100 on our SVG canvas
  reportedBy: string;
  createdAt: string;
  votes: number;
  votedUsers: string[];
  comments: Comment[];
  aiAnalysis?: AIAnalysis;
  aiResolutionPlan?: PlanStep[];
  imageUrl?: string;
}

export interface Hotspot {
  area: string;
  description: string;
  riskLevel: 'low' | 'medium' | 'high';
}

export interface PredictiveInsights {
  safetyScore: string;
  scoreJustification: string;
  hotspots: Hotspot[];
  preventiveTips: string[];
  trends: string;
}

export interface UserProfile {
  name: string;
  heroScore: number;
  level: string;
  reportedCount: number;
  verifiedCount: number;
  badges: string[];
}
