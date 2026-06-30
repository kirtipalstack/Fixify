import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Google Gen AI
// Safe initialization - checks if key exists before constructing or falls back gracefully
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("WARNING: GEMINI_API_KEY is not configured or uses default value.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

app.use(express.json());

// In-Memory Database for Community Issues
interface Comment {
  id: string;
  user: string;
  text: string;
  createdAt: string;
  isOfficial?: boolean;
}

interface AIAnalysis {
  safetyTips: string[];
  communityImpact: string;
  tags: string[];
  suggestedDepartment: string;
}

interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'reported' | 'verified' | 'in_progress' | 'resolved';
  urgency: 'low' | 'medium' | 'high' | 'critical';
  latitude: number;
  longitude: number;
  mapX: number; // 0 to 100 percentage
  mapY: number; // 0 to 100 percentage
  reportedBy: string;
  createdAt: string;
  votes: number;
  votedUsers: string[];
  comments: Comment[];
  aiAnalysis?: AIAnalysis;
  aiResolutionPlan?: { step: number; title: string; description: string; owner: string }[];
  imageUrl?: string;
}

let issues: Issue[] = [
  {
    id: "issue-1",
    title: "Deep Double Pothole on Maple Avenue Lane 2",
    description: "Two very deep potholes right after the intersection of Maple and 5th. Multiple cars have had to swerve suddenly into the oncoming lane, causing dangerous near-misses. It is especially hazardous at night or during rainfall when filled with water.",
    category: "Roads & Sidewalks",
    status: "reported",
    urgency: "high",
    latitude: 37.7749,
    longitude: -122.4194,
    mapX: 25,
    mapY: 35,
    reportedBy: "Alex Chen",
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    votes: 14,
    votedUsers: ["user-123", "user-456"],
    comments: [
      {
        id: "c1",
        user: "Sarah Jenkins",
        text: "I almost popped a tire here yesterday evening! It's super hard to see in the dark.",
        createdAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString()
      },
      {
        id: "c2",
        user: "Marcus Brody",
        text: "We should put a temporary caution cone there until public works arrives.",
        createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
      }
    ],
    aiAnalysis: {
      safetyTips: [
        "Slow down well before the intersection of Maple and 5th Avenue.",
        "Maintain extra distance from vehicles ahead to spot the hazard early.",
        "Avoid sudden lane changes; stop or slow down instead if oncoming traffic is present."
      ],
      communityImpact: "High risk of vehicular damage and potential head-on collisions due to drivers swerving into oncoming traffic to bypass the pothole.",
      tags: ["Pothole", "Road Safety", "Hazard", "High Traffic"],
      suggestedDepartment: "Department of Transportation & Public Works"
    }
  },
  {
    id: "issue-2",
    title: "Main Water Line Leak Flooding Sidewalk",
    description: "Clean water is continuously gushing from beneath the pavement near 450 Oak Street. The sidewalk is completely submerged, turning the adjacent soil into deep mud, and wasting hundreds of gallons of treated water. It is creating a slipping hazard.",
    category: "Water & Utilities",
    status: "in_progress",
    urgency: "medium",
    latitude: 37.7812,
    longitude: -122.4125,
    mapX: 65,
    mapY: 20,
    reportedBy: "Elena Rostova",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
    votes: 8,
    votedUsers: ["user-789"],
    comments: [
      {
        id: "c3",
        user: "Greenridge Utilities Dispatch",
        text: "A technician team has been dispatched to isolate the leaking pipe section. Excavation scheduled for tomorrow morning.",
        createdAt: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
        isOfficial: true
      }
    ],
    aiAnalysis: {
      safetyTips: [
        "Walk on the opposite side of Oak Street to avoid mud and pooling water.",
        "Do not walk or ride bicycles through the flooded grassy areas as ground may be unstable.",
        "Report any drop in residential water pressure to Greenridge Municipal Utilities."
      ],
      communityImpact: "Significant water waste and erosion of local soil, accompanied by localized slipping hazards and sidewalk blockages.",
      tags: ["Water Leak", "Flooding", "Resource Waste", "Utility Failure"],
      suggestedDepartment: "Municipal Utilities & Water Board"
    },
    aiResolutionPlan: [
      { step: 1, title: "Isolate Water Main", description: "Close valves surrounding the leak to prevent further treated water wastage.", owner: "Municipal Agency" },
      { step: 2, title: "Excavate & Repair", description: "Dig up the damaged section of the main pipe and install a structural clamp or replacement pipe.", owner: "Municipal Agency" },
      { step: 3, title: "Restore Ground & Pavement", description: "Refill the excavated soil, repair the concrete sidewalk slab, and re-seed any damaged green space.", owner: "Municipal Agency" },
      { step: 4, title: "Volunteer Landscaping", description: "Coordinate community cleanup to restore parkway borders affected by mud runoff.", owner: "Citizen Volunteers" }
    ]
  },
  {
    id: "issue-3",
    title: "Entire Block Dark - 3 Streetlights Out on Pine Ave",
    description: "The streetlights from 12th to 14th street on Pine Avenue are completely dead. This entire pedestrian pathway is pitched black at night. Pedestrians returning from the transit station have to use their phone flashlights, and residents feel highly insecure.",
    category: "Public Lighting",
    status: "verified",
    urgency: "medium",
    latitude: 37.7780,
    longitude: -122.4150,
    mapX: 45,
    mapY: 70,
    reportedBy: "Derrick Vance",
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    votes: 21,
    votedUsers: ["user-111", "user-222"],
    comments: [
      {
        id: "c4",
        user: "Chief Inspector Bradley",
        text: "Report submitted to the electric grid contractor. This looks like a ballast controller failure.",
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        isOfficial: true
      }
    ],
    aiAnalysis: {
      safetyTips: [
        "Avoid walking alone on Pine Ave after sunset; use the brighter alternative of Elm St.",
        "Always carry a flashlight or keep your smartphone light active to stay visible to drivers.",
        "Report any suspicious activity immediately to local neighborhood watch teams."
      ],
      communityImpact: "Severely reduced pedestrian safety and heightened vulnerability to tripping or crime along a major commuter walkway.",
      tags: ["Streetlights", "Darkness", "Pedestrian Safety", "Electrical Grid"],
      suggestedDepartment: "Bureau of Street Lighting & Electric Grid"
    },
    aiResolutionPlan: [
      { step: 1, title: "Validate Electrical Circuit", description: "Inspect the localized transformer and circuit breaker panel servicing Pine Ave lights.", owner: "Municipal Agency" },
      { step: 2, title: "Replace Defective Ballasts/Bulbs", description: "Use a bucket truck to replace burnt out LED units or failed ballasts on all 3 lamp poles.", owner: "Municipal Agency" },
      { step: 3, title: "Community Walkthrough", description: "Organize a nighttime volunteer safety walk to verify light coverage and report any remaining shadows.", owner: "Citizen Volunteers" }
    ]
  },
  {
    id: "issue-4",
    title: "Illegal Electronic Waste Dumping by Canal Path",
    description: "Several old cathode-ray tube TV monitors, paint cans, tires, and bags of roofing tiles have been illegally dumped behind the Riverside public park canal path. Rain is starting to wash chemicals into the water channel.",
    category: "Waste Management",
    status: "reported",
    urgency: "medium",
    latitude: 37.7765,
    longitude: -122.4080,
    mapX: 80,
    mapY: 55,
    reportedBy: "Sophia Patel",
    createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    votes: 5,
    votedUsers: [],
    comments: [],
    aiAnalysis: {
      safetyTips: [
        "Do not touch or attempt to lift the television tubes; broken glass may contain lead and mercury.",
        "Keep pets and children away from the colorful fluid runoff near the paint cans.",
        "Note and report any suspicious commercial vans idling near the canal pathway at late hours."
      ],
      communityImpact: "Direct threat of hazardous chemical runoff into the local waterway, ecosystem disruption, and aesthetic degradation of a popular recreation trail.",
      tags: ["Illegal Dumping", "E-Waste", "Canal Pollution", "Hazardous Waste"],
      suggestedDepartment: "Environmental Protection & Sanitation Department"
    }
  },
  {
    id: "issue-5",
    title: "Fallen Oak Branch Blocking Playground Gate",
    description: "A huge oak branch snapped off during yesterday's storm. It's completely blocking the north gate of the Greenridge community children's playground. Part of the branch is resting on the metal fence, which looks bent and potentially unstable.",
    category: "Parks & Public Spaces",
    status: "resolved",
    urgency: "high",
    latitude: 37.7725,
    longitude: -122.4170,
    mapX: 30,
    mapY: 82,
    reportedBy: "Tomás Perez",
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    votes: 32,
    votedUsers: [],
    comments: [
      {
        id: "c5",
        user: "Clara Finch",
        text: "The Parks department crew was here today with chain saws! They cleared the entrance and secured the fence. Outstanding response!",
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    aiAnalysis: {
      safetyTips: [
        "Do not climb or let children climb on the remaining broken branches in the trees.",
        "Use the southern gate near the parking lot to access the playground instead."
      ],
      communityImpact: "Blocked access to public recreational facilities and hazard of hanging branches falling on children.",
      tags: ["Storm Damage", "Fallen Tree", "Public Park", "Fence Damage"],
      suggestedDepartment: "Parks & Recreation Management Bureau"
    },
    aiResolutionPlan: [
      { step: 1, title: "Clear Pathway", description: "Use chainsaws to section and stack the fallen branch away from the gate.", owner: "Municipal Agency" },
      { step: 2, title: "Assess Tree Stability", description: "An arborist should examine the parent oak tree to ensure other branches are not at risk of snapping.", owner: "Municipal Agency" },
      { step: 3, title: "Fence Structural Repair", description: "Weld and reinforce the bent chain-link sections of the playground gate border.", owner: "Municipal Agency" },
      { step: 4, title: "Mulch Distribution", description: "Run the branch through a woodchipper and distribute mulch along the playground walkways.", owner: "Joint Effort" }
    ]
  },
  {
    id: "issue-6",
    title: "Exposed Live Wiring at Base of Pine Ave Streetlight #14",
    description: "The metal cover plate at the base of streetlight pole #14 has been pried open or knocked off, exposing thick live 240V electrical cables. It is directly next to the bus shelter and highly hazardous to kids, pets, or pedestrians brushing past it, especially in wet weather.",
    category: "Public Lighting",
    status: "reported",
    urgency: "critical",
    latitude: 37.7772,
    longitude: -122.4145,
    mapX: 47,
    mapY: 42,
    reportedBy: "Gregory Miller",
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
    votes: 27,
    votedUsers: [],
    comments: [
      {
        id: "c6",
        user: "Officer Miller",
        text: "Placed caution tape around the pole as a temporary warning. We need municipal power crews to patch this ASAP.",
        createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
      }
    ],
    aiAnalysis: {
      safetyTips: [
        "Stay at least 5 meters away from pole #14.",
        "Do not touch the pole structure under any circumstances.",
        "Advise others walking past to keep clear."
      ],
      communityImpact: "Extremely high risk of fatal electrocution or electrical fire in a high-density pedestrian transit zone.",
      tags: ["Exposed Wiring", "Electrical Hazard", "Streetlight", "Critical"],
      suggestedDepartment: "Department of Water & Power (Electrical Infrastructure Division)"
    }
  },
  {
    id: "issue-7",
    title: "Severely Clogged Storm Drain Causing Flooding on Maple Cycle Lane",
    description: "The storm drain at Maple Ave and Elm St intersection is completely packed with leaves, plastic bottles, and thick silt. Every time it drizzles, the bike lane gets submerged under 6 inches of filthy water, forcing cyclists to suddenly merge into fast-moving vehicle traffic.",
    category: "Water & Utilities",
    status: "verified",
    urgency: "medium",
    latitude: 37.7753,
    longitude: -122.4190,
    mapX: 25,
    mapY: 53,
    reportedBy: "Elena Rostova",
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    votes: 18,
    votedUsers: [],
    comments: [
      {
        id: "c7",
        user: "CycleGreenridge",
        text: "Verified. Rode past this today and had to swerve around a huge puddle. It's super dangerous.",
        createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    aiAnalysis: {
      safetyTips: [
        "Cyclists should dismount and walk on the sidewalk around this flooded stretch.",
        "Do not attempt to clear the grate yourself without safety gloves.",
        "Reduce driving speed when passing through the intersection."
      ],
      communityImpact: "Significant traffic disruption for cyclists, elevated risk of collision with motor vehicles, and localized sidewalk damage from standing water.",
      tags: ["Blocked Drain", "Street Flooding", "Bicycle Safety", "Silt Clog"],
      suggestedDepartment: "Bureau of Sanitation (Stormwater Management Division)"
    }
  },
  {
    id: "issue-8",
    title: "Overgrown Poison Oak Encroaching on Riverside Canal East Trail",
    description: "Thick bushes of poison oak and wild blackberry vines have grown unchecked, completely narrowing the dirt trail of the Riverside Canal pathway near the pedestrian footbridge. Walkers and runners are forced to rub against the leaves, causing severe allergic reactions.",
    category: "Parks & Public Spaces",
    status: "in_progress",
    urgency: "low",
    latitude: 37.7760,
    longitude: -122.4075,
    mapX: 88,
    mapY: 42,
    reportedBy: "Marcus Brody",
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    votes: 9,
    votedUsers: [],
    comments: [
      {
        id: "c8",
        user: "Clara Finch",
        text: "My dog got poison oak oils on her fur here last week. Glad to see it is marked in progress!",
        createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    aiAnalysis: {
      safetyTips: [
        "Wear long pants and high socks when hiking this section of the Canal East Trail.",
        "Do not let pets wander into the thick brush along the canal edge.",
        "Wash skin with dish soap immediately if accidental contact occurs."
      ],
      communityImpact: "Reduces usability of a popular recreational asset and poses public health risks due to allergic reactions.",
      tags: ["Poison Oak", "Overgrown Brush", "Trail Safety", "Parks Maintenance"],
      suggestedDepartment: "Parks & Recreation (Vegetation Management Dept)"
    }
  },
  {
    id: "issue-9",
    title: "Overflowing Civic Compost Hub & Raccoon Infestation",
    description: "The public compost bin behind the Greenridge transit station is overflowing with bags of organic waste. The latches are broken, and the station has become a feeding ground for raccoons and rats. The foul odor is spreading to the platform, and waste is scattered everywhere.",
    category: "Waste Management",
    status: "reported",
    urgency: "medium",
    latitude: 37.7795,
    longitude: -122.4110,
    mapX: 37,
    mapY: 8,
    reportedBy: "Tomás Perez",
    createdAt: new Date(Date.now() - 15 * 60 * 60 * 1000).toISOString(), // 15 hours ago
    votes: 11,
    votedUsers: [],
    comments: [],
    aiAnalysis: {
      safetyTips: [
        "Keep a safe distance from the raccoons, especially during twilight hours.",
        "Double-bag any organic waste if you must drop it off, or use household bins until resolved.",
        "Do not leave pet food or loose scraps nearby."
      ],
      communityImpact: "Public sanitation crisis, odor nuisance for commuters, and risk of rabies or other zoonotic pest-borne diseases.",
      tags: ["Compost Overflow", "Pest Infestation", "Odor Nuisance", "Transit Center"],
      suggestedDepartment: "Municipal Sanitation & Pest Control Bureau"
    }
  },
  {
    id: "issue-10",
    title: "Cracked Concrete Sidewalk Slab Creating Tripping Hazard",
    description: "An old tree root has completely buckled and cracked the concrete sidewalk slab in front of 220 Elm Street. The slab is raised by nearly 4 inches, creating a high-risk tripping ledge. Several elderly residents have tripped and injured themselves here recently.",
    category: "Roads & Sidewalks",
    status: "resolved",
    urgency: "medium",
    latitude: 37.7735,
    longitude: -122.4162,
    mapX: 18,
    mapY: 55,
    reportedBy: "Derrick Vance",
    createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    votes: 35,
    votedUsers: [],
    comments: [
      {
        id: "c9",
        user: "ElderlyAdvocate",
        text: "Thank you for fixing this! The crew did a beautiful job shaving down the concrete lip and patching the tree root.",
        createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    aiAnalysis: {
      safetyTips: [
        "Exercise caution when walking past 220 Elm Street.",
        "Ensure children on scooters or skates slow down completely before this section.",
        "Use street-level walking paths if using a wheelchair or stroller."
      ],
      communityImpact: "Severe sidewalk walking obstruction and liability hazard from falling incidents involving vulnerable residents.",
      tags: ["Buckled Sidewalk", "Tripping Hazard", "Tree Roots", "Concrete Repair"],
      suggestedDepartment: "Bureau of Street Services (Concrete Maintenance)"
    }
  }
];

// --- API Endpoints ---

// 1. Get All Issues
app.get("/api/issues", (req, res) => {
  res.json({ status: "success", data: issues });
});

// 2. Report/Create a New Issue
app.post("/api/issues", (req, res) => {
  const { title, description, category, latitude, longitude, mapX, mapY, reportedBy, imageUrl, aiAnalysis } = req.body;

  if (!title || !description || !category) {
    return res.status(400).json({ error: "Title, description, and category are required fields." });
  }

  const newIssue: Issue = {
    id: `issue-${Date.now()}`,
    title,
    description,
    category,
    status: "reported",
    urgency: aiAnalysis?.urgency || "medium",
    latitude: latitude || 37.7749,
    longitude: longitude || -122.4194,
    mapX: mapX !== undefined ? mapX : Math.floor(Math.random() * 80) + 10,
    mapY: mapY !== undefined ? mapY : Math.floor(Math.random() * 80) + 10,
    reportedBy: reportedBy || "Anonymous Hero",
    createdAt: new Date().toISOString(),
    votes: 1,
    votedUsers: ["current-user"], // Upvoted automatically by creator
    comments: [],
    imageUrl,
    aiAnalysis: aiAnalysis || {
      safetyTips: ["Caution advised around the reported location.", "Maintain safe distance from any structural hazards."],
      communityImpact: "Awaiting deeper analysis. Community vigilance is recommended.",
      tags: [category.replace(/[^a-zA-Z]/g, "")],
      suggestedDepartment: "General Municipal Services"
    }
  };

  issues.unshift(newIssue);
  res.status(201).json({ status: "success", data: newIssue });
});

// 3. Upvote/Verify an Issue
app.post("/api/issues/:id/vote", (req, res) => {
  const { id } = req.params;
  const { userId } = req.body;

  const issue = issues.find(i => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  const user = userId || "current-user";
  const userIndex = issue.votedUsers.indexOf(user);

  if (userIndex > -1) {
    // Undo vote
    issue.votedUsers.splice(userIndex, 1);
    issue.votes = Math.max(0, issue.votes - 1);
  } else {
    // Add vote
    issue.votedUsers.push(user);
    issue.votes += 1;

    // Gamification state transition triggers
    // Transition from reported to verified if upvotes exceed 5
    if (issue.status === "reported" && issue.votes >= 5) {
      issue.status = "verified";
    }
  }

  res.json({ status: "success", data: { votes: issue.votes, status: issue.status, votedUsers: issue.votedUsers } });
});

// 4. Update Status of an Issue (Admin/Official/Community verified action)
app.patch("/api/issues/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!["reported", "verified", "in_progress", "resolved"].includes(status)) {
    return res.status(400).json({ error: "Invalid status value." });
  }

  const issue = issues.find(i => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  issue.status = status;
  res.json({ status: "success", data: issue });
});

// 5. Add a Comment to an Issue
app.post("/api/issues/:id/comments", (req, res) => {
  const { id } = req.params;
  const { user, text, isOfficial } = req.body;

  if (!user || !text) {
    return res.status(400).json({ error: "User and text are required fields for commenting." });
  }

  const issue = issues.find(i => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  const newComment: Comment = {
    id: `comment-${Date.now()}`,
    user,
    text,
    createdAt: new Date().toISOString(),
    isOfficial: !!isOfficial
  };

  issue.comments.push(newComment);
  res.status(201).json({ status: "success", data: newComment });
});

// 6. AI Categorize and Analyze via Gemini
app.post("/api/categorize", async (req, res) => {
  const { description, imageDescription } = req.body;

  if (!description) {
    return res.status(400).json({ error: "Description is required for AI categorization." });
  }

  const aiClient = getGeminiClient();
  if (!aiClient) {
    // Fallback if API key is not configured
    // Simulated intelligent responses based on keyword matching
    const textLower = description.toLowerCase();
    let category = "Roads & Sidewalks";
    let urgency = "medium";
    let tags = ["Community", "Infrastructure"];
    let communityImpact = "Potential safety hazard and aesthetic nuisance in the local neighborhood.";
    let safetyTips = ["Keep a close eye on your surroundings.", "Alert neighbors about this issue."];
    let suggestedDepartment = "General Municipal Works";

    if (textLower.includes("leak") || textLower.includes("water") || textLower.includes("flooding") || textLower.includes("pipe")) {
      category = "Water & Utilities";
      tags = ["Water Leak", "Utilities", "Erosion"];
      suggestedDepartment = "Municipal Water & Sewerage Board";
      urgency = textLower.includes("flood") || textLower.includes("gush") ? "high" : "medium";
      communityImpact = "Erosion of soil, clean water wastage, and local sidewalk flooding.";
      safetyTips = ["Do not drive or walk through fast-moving water.", "Monitor indoor water pressure."];
    } else if (textLower.includes("light") || textLower.includes("dark") || textLower.includes("bulb") || textLower.includes("lamp")) {
      category = "Public Lighting";
      tags = ["Streetlights", "Lighting Fail", "Dark Street"];
      suggestedDepartment = "Bureau of Public Lighting";
      urgency = "medium";
      communityImpact = "Reduced safety for night commuters, increased crime vulnerability, and tripping hazards.";
      safetyTips = ["Use alternative well-lit routes.", "Carry a personal safety light or cell phone."];
    } else if (textLower.includes("pothole") || textLower.includes("crack") || textLower.includes("sidewalk") || textLower.includes("asphalt")) {
      category = "Roads & Sidewalks";
      tags = ["Pothole", "Pavement Damage", "Road Hazard"];
      suggestedDepartment = "Department of Transportation & Public Works";
      urgency = textLower.includes("deep") || textLower.includes("tire") ? "high" : "low";
      communityImpact = "High risk of vehicle tire damage, suspensions misalignment, and sudden braking hazards.";
      safetyTips = ["Slow down and maintain extra distance behind other cars.", "Do not swerve into oncoming traffic lanes."];
    } else if (textLower.includes("trash") || textLower.includes("garbage") || textLower.includes("dump") || textLower.includes("litter")) {
      category = "Waste Management";
      tags = ["Littering", "Illegal Dumping", "Sanitation"];
      suggestedDepartment = "Sanitation & Waste Disposal Department";
      urgency = textLower.includes("smell") || textLower.includes("chemicals") ? "high" : "low";
      communityImpact = "Rodent attraction, bad odors, environmental degradation, and chemical leaching risks.";
      safetyTips = ["Do not touch abandoned electronics or chemical waste.", "Dispose of household rubbish in designated bins only."];
    } else if (textLower.includes("park") || textLower.includes("tree") || textLower.includes("playground") || textLower.includes("bench")) {
      category = "Parks & Public Spaces";
      tags = ["Public Park", "Fallen Tree", "Recreation"];
      suggestedDepartment = "Parks & Recreation Management Bureau";
      urgency = textLower.includes("block") || textLower.includes("danger") ? "high" : "medium";
      communityImpact = "Reduced access to family recreation zones and danger of falling dead branches.";
      safetyTips = ["Observe boundaries around damaged park apparatuses.", "Report broken swings immediately."];
    }

    return res.json({
      status: "success",
      source: "local-rule-engine",
      data: { category, urgency, tags, communityImpact, safetyTips, suggestedDepartment }
    });
  }

  try {
    const prompt = `
      Analyze the following community issue description reported by a citizen.
      If a simulated image description is provided, include it in your analysis.
      
      User Description: "${description}"
      Simulated Image Details: "${imageDescription || "None provided"}"
      
      Categorize and assess this issue accurately.
      You must respond with a JSON object matching this schema:
      {
        "category": "Roads & Sidewalks" | "Water & Utilities" | "Public Lighting" | "Waste Management" | "Parks & Public Spaces",
        "urgency": "low" | "medium" | "high" | "critical",
        "tags": ["tag1", "tag2", "tag3"],
        "communityImpact": "A brief 1-2 sentence description of physical or emotional community impact.",
        "safetyTips": ["Tip 1", "Tip 2", "Tip 3"],
        "suggestedDepartment": "Official name of the city department responsible for fixing this"
      }
      
      Ensure your response is valid JSON and strictly follows this format.
    `;

    const response = await aiClient.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            category: {
              type: "STRING",
              enum: ["Roads & Sidewalks", "Water & Utilities", "Public Lighting", "Waste Management", "Parks & Public Spaces"]
            },
            urgency: {
              type: "STRING",
              enum: ["low", "medium", "high", "critical"]
            },
            tags: {
              type: "ARRAY",
              items: { type: "STRING" }
            },
            communityImpact: { type: "STRING" },
            safetyTips: {
              type: "ARRAY",
              items: { type: "STRING" }
            },
            suggestedDepartment: { type: "STRING" }
          },
          required: ["category", "urgency", "tags", "communityImpact", "safetyTips", "suggestedDepartment"]
        }
      }
    });

    const parsedData = JSON.parse(response.text || "{}");
    res.json({
      status: "success",
      source: "gemini-api",
      data: parsedData
    });
  } catch (error: any) {
    console.error("Gemini analysis error:", error);
    res.status(500).json({ error: "Failed to analyze issue with AI. Fallback response generated.", details: error.message });
  }
});

// 7. AI Generate Solution/Resolution Plan via Gemini
app.post("/api/issues/:id/solution-plan", async (req, res) => {
  const { id } = req.params;

  const issue = issues.find(i => i.id === id);
  if (!issue) {
    return res.status(404).json({ error: "Issue not found" });
  }

  // If a plan already exists, return it
  if (issue.aiResolutionPlan && issue.aiResolutionPlan.length > 0) {
    return res.json({ status: "success", data: issue.aiResolutionPlan });
  }

  const aiClient = getGeminiClient();
  if (!aiClient) {
    // Local fallback plan
    const fallbackPlan = [
      { step: 1, title: "Official Report Validation", description: "City agency validates the citizen report and confirms the coordinate data.", owner: "Municipal Agency" },
      { step: 2, title: "Resource Scheduling", description: "Allocate materials, vehicles, and labor budget for repairing this specific issue.", owner: "Municipal Agency" },
      { step: 3, title: "Direct Intervention", description: "Contractor or city crew implements the physical repair at the site.", owner: "Municipal Agency" },
      { step: 4, title: "Community Restoration Review", description: "Citizen volunteers verify the repair is complete and cleanup minor collateral waste.", owner: "Citizen Volunteers" }
    ];
    issue.aiResolutionPlan = fallbackPlan;
    return res.json({ status: "success", source: "local-rule-engine", data: fallbackPlan });
  }

  try {
    const prompt = `
      Create a collaborative community-municipal resolution plan for the following issue.
      Include a mix of tasks for "Citizen Volunteers", "Municipal Agency", or "Joint Effort".
      The plan should contain between 3 to 5 realistic, sequential steps.
      
      Issue Title: "${issue.title}"
      Category: "${issue.category}"
      Description: "${issue.description}"
      Urgency: "${issue.urgency}"
      
      Respond with a JSON array of steps matching this schema:
      [
        {
          "step": 1,
          "title": "Short title of step",
          "description": "Short explanation of what needs to happen.",
          "owner": "Citizen Volunteers" | "Municipal Agency" | "Joint Effort"
        }
      ]
    `;

    const response = await aiClient.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              step: { type: "INTEGER" },
              title: { type: "STRING" },
              description: { type: "STRING" },
              owner: { type: "STRING", enum: ["Citizen Volunteers", "Municipal Agency", "Joint Effort"] }
            },
            required: ["step", "title", "description", "owner"]
          }
        }
      }
    });

    const steps = JSON.parse(response.text || "[]");
    issue.aiResolutionPlan = steps;
    res.json({ status: "success", source: "gemini-api", data: steps });
  } catch (error: any) {
    console.error("Gemini solution plan generation error:", error);
    // Safe fallback
    const fallbackPlan = [
      { step: 1, title: "Official Safety Inspection", description: "The municipal engineering department conducts an onsite inspection of the reported area.", owner: "Municipal Agency" },
      { step: 2, title: "Repair Mobilization", description: "A regional maintenance team is scheduled to repair the fault with high priority materials.", owner: "Municipal Agency" },
      { step: 3, title: "Community Safety Watch", description: "Neighborhood volunteers set up indicators and alert drivers until repair is fully completed.", owner: "Citizen Volunteers" }
    ];
    issue.aiResolutionPlan = fallbackPlan;
    res.json({ status: "success", source: "fallback", data: fallbackPlan });
  }
});

// 8. AI General Predictive Insights & Neighborhood Hotspots
app.get("/api/predictive-insights", async (req, res) => {
  const aiClient = getGeminiClient();

  // Basic stats for summary
  const total = issues.length;
  const byCategory = issues.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  if (!aiClient) {
    // Return high-fidelity pre-compiled insights
    return res.json({
      status: "success",
      source: "local-rule-engine",
      data: {
        safetyScore: "B-",
        scoreJustification: "Greenridge shows strong community engagement (high verification rates on outages), but critical road potholes and hazardous dumping near water channels require rapid intervention to avoid accidents.",
        hotspots: [
          {
            area: "Maple Ave Crossing",
            description: "High concentration of pavement deterioration. Two critical pothole entries reported within a 100-meter radius, risking tyre damage.",
            riskLevel: "high"
          },
          {
            area: "Pine Ave Corridor (12th - 14th)",
            description: "A dark zone has formed due to multiple adjacent streetlamp failures, leading to heightened pedestrian insecurity at night.",
            riskLevel: "medium"
          },
          {
            area: "Riverside Canal Borders",
            description: "A growing pattern of nighttime electronic waste dump sites has been logged. Risks chemical runoff into the canal.",
            riskLevel: "medium"
          }
        ],
        preventiveTips: [
          "Deploy scheduled pothole patchers to Maple Avenue prior to upcoming weekend storms.",
          "Partner with local electronics stores to establish a monthly free 'Safe E-Waste Recycle Day' in Riverside Park to counter illegal canal dumping.",
          "Request utility contractors to upgrade Pine Avenue streetlights to remote-diagnosable smart LEDs."
        ],
        trends: "Infrastructure issues constitute 40% of reports. Community verifications have risen by 35% this week, showing elevated public vigilance."
      }
    });
  }

  try {
    const issuesBrief = issues.map(i => ({
      title: i.title,
      category: i.category,
      status: i.status,
      urgency: i.urgency,
      votes: i.votes,
      mapX: i.mapX,
      mapY: i.mapY
    }));

    const prompt = `
      Analyze the following active community issues database for the neighborhood of 'Greenridge':
      Issues List: ${JSON.stringify(issuesBrief)}
      
      Generate a predictive analysis report for city planners and community organizers.
      Assess the active problems and pinpoint danger hotspots, calculate an overall Safety Score (A to F), and provide preventative recommendations.
      
      You must respond with a JSON object matching this exact schema:
      {
        "safetyScore": "A" | "B" | "C" | "D" | "F" | "A-" | "B+" | "B-" | "C+" | "C-" | "D+",
        "scoreJustification": "A 1-2 sentence justification for the letter grade.",
        "hotspots": [
          { "area": "Name of area", "description": "Why is it a hotspot?", "riskLevel": "low" | "medium" | "high" }
        ],
        "preventiveTips": [
          "Actionable preventative tip 1",
          "Actionable preventative tip 2",
          "Actionable preventative tip 3"
        ],
        "trends": "A short summary of current community trends (e.g., rise in reports, response speeds)."
      }
    `;

    const response = await aiClient.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            safetyScore: { type: "STRING" },
            scoreJustification: { type: "STRING" },
            hotspots: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  area: { type: "STRING" },
                  description: { type: "STRING" },
                  riskLevel: { type: "STRING", enum: ["low", "medium", "high"] }
                },
                required: ["area", "description", "riskLevel"]
              }
            },
            preventiveTips: {
              type: "ARRAY",
              items: { type: "STRING" }
            },
            trends: { type: "STRING" }
          },
          required: ["safetyScore", "scoreJustification", "hotspots", "preventiveTips", "trends"]
        }
      }
    });

    const parsedInsights = JSON.parse(response.text || "{}");
    res.json({
      status: "success",
      source: "gemini-api",
      data: parsedInsights
    });
  } catch (error: any) {
    console.error("Gemini predictive insights error:", error);
    res.status(500).json({ error: "Failed to generate predictive insights", details: error.message });
  }
});


// --- Serve Client Assets ---

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Fixify Server] Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
