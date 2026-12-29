import {
  DEMO_BATCH_SESSIONS,
  DEMO_CERTIFICATES,
  DEMO_LEETCODE_ASSIGNMENTS,
  DEMO_LESSONS,
  DEMO_TOPIC_DOUBTS,
  type BatchSessionRecord,
  type LeetCodeAssignmentRecord,
  type TopicDoubtRecord,
} from "@/lib/lmsContent"
import { SAMPLE_COHORT_DATA } from "@/lib/tpoAnalytics"
import type {
  CollegeRecord,
  CohortRecord,
  PersistedProjectSubmission,
  ScheduledOaRecord,
} from "@/types/lms"

export {
  DEMO_BATCH_SESSIONS,
  DEMO_CERTIFICATES,
  DEMO_LEETCODE_ASSIGNMENTS,
  DEMO_LESSONS,
  DEMO_TOPIC_DOUBTS,
  SAMPLE_COHORT_DATA,
}

export const DEMO_MENTOR_DOUBTS: TopicDoubtRecord[] = [
  ...DEMO_TOPIC_DOUBTS,
  {
    id: "sample-doubt-2",
    userId: "sample-stu-6",
    studentName: "Meghana Rao",
    programSlug: "dsa",
    contextId: "lesson-dsa-sliding-window",
    contextLabel: "DSA · Sliding Window",
    question: "Why does shrinking the left pointer inside a while-loop still stay O(N) instead of O(N²)?",
    status: "open",
    mentorReply: "",
    repliedBy: "",
    createdAt: "2026-12-27",
  },
  {
    id: "sample-doubt-3",
    userId: "sample-stu-5",
    studentName: "Karthik Varma",
    programSlug: "web-development",
    contextId: "lesson-web-rest-auth",
    contextLabel: "Web Dev · REST & JWT",
    question: "Should refresh tokens stay in HttpOnly cookies instead of localStorage for campus apps?",
    status: "open",
    mentorReply: "",
    repliedBy: "",
    createdAt: "2026-12-28",
  },
]

export const DEMO_STUDENT_LC_ASSIGNMENTS: Array<
  LeetCodeAssignmentRecord & { initialVerified?: boolean }
> = [
  ...DEMO_LEETCODE_ASSIGNMENTS.map((item, idx) => ({
    ...item,
    initialVerified: idx === 0,
  })),
  {
    id: "sample-lc-3",
    cohortId: "demo-cohort",
    programSlug: "dsa",
    slug: "subarray-sum-equals-k",
    title: "Subarray Sum Equals K",
    difficulty: "Medium",
    dueDate: "Week 3",
    notes: "Prefix sum + hashmap pattern for negative integers.",
    createdBy: "demo-mentor",
    initialVerified: true,
  },
  {
    id: "sample-lc-4",
    cohortId: "demo-cohort",
    programSlug: "dsa",
    slug: "longest-substring-without-repeating-characters",
    title: "Longest Substring Without Repeating Characters",
    difficulty: "Medium",
    dueDate: "Week 4",
    notes: "Variable sliding window with last-seen index map.",
    createdBy: "demo-mentor",
    initialVerified: false,
  },
  {
    id: "sample-lc-5",
    cohortId: "demo-cohort",
    programSlug: "dsa",
    slug: "trapping-rain-water",
    title: "Trapping Rain Water",
    difficulty: "Hard",
    dueDate: "Week 5",
    notes: "Two-pointer O(1) space optimization after prefix-max draft.",
    createdBy: "demo-mentor",
    initialVerified: false,
  },
]

export const DEMO_UPCOMING_SESSIONS: Array<BatchSessionRecord & { initiallyPresent?: boolean }> = [
  ...DEMO_BATCH_SESSIONS.map((s, idx) => ({
    ...s,
    initiallyPresent: idx === 1,
  })),
  {
    id: "sample-sess-3",
    collegeId: "demo-college",
    cohortId: "demo-cohort",
    title: "Sliding Window & Two-Pointer Clinic",
    sessionDate: "2026-12-30",
    checkInCode: "SW482K",
    active: true,
    createdBy: "demo-mentor",
    initiallyPresent: false,
  },
  {
    id: "sample-sess-4",
    collegeId: "demo-college",
    cohortId: "demo-cohort",
    title: "REST API Auth & Deployment Review",
    sessionDate: "2026-12-22",
    checkInCode: "API91M",
    active: false,
    createdBy: "demo-mentor",
    initiallyPresent: true,
  },
]

export const DEMO_TRACK_PROGRESS_PCT: Record<string, number> = {
  python: 82,
  dsa: 58,
  "web-development": 44,
  "machine-learning": 25,
}

export const DEMO_COLLEGES: CollegeRecord[] = [
  { id: "sample-col-1", name: "JNTU College of Engineering", city: "Hyderabad" },
  { id: "sample-col-2", name: "VNR VJIET Campus", city: "Hyderabad" },
]

export const DEMO_COHORTS: CohortRecord[] = [
  {
    id: "sample-coh-1",
    collegeId: "sample-col-1",
    collegeName: "JNTU College of Engineering",
    name: "3rd Year CSE/IT Placement Batch",
    targetYear: "3rd Year",
    inviteCode: "SMK-CSE-2026",
    active: true,
  },
  {
    id: "sample-coh-2",
    collegeId: "sample-col-2",
    collegeName: "VNR VJIET Campus",
    name: "Final Year Day-1 OA Sprint",
    targetYear: "Final Year",
    inviteCode: "SMK-SPRINT-26",
    active: true,
  },
]

export const DEMO_SCHEDULED_OAS: ScheduledOaRecord[] = [
  {
    id: "oa-service-01",
    title: "Campus Service-Tier Coding Mock #1",
    tier: "Service / Core IT",
    durationMinutes: 30,
    cohortId: "sample-coh-1",
    published: true,
  },
  {
    id: "oa-product-01",
    title: "Product Engineering DSA Round #1",
    tier: "Product Engineering",
    durationMinutes: 45,
    cohortId: "sample-coh-1",
    published: true,
  },
]

export const DEMO_PENDING_CAPSTONES: PersistedProjectSubmission[] = [
  {
    id: "sample-cap-1",
    userId: "sample-stu-3",
    studentName: "Rohan Deshmukh",
    studentHandle: "rohan-it26",
    programSlug: "web-development",
    title: "Placement Cell Drive Scheduler & Resume Screener",
    repoUrl: "https://github.com/smk-techvora-demo/placement-scheduler",
    liveUrl: "https://placement-scheduler-demo.vercel.app",
    status: "pending",
    rubricArchitecture: 0,
    rubricEdgeCases: 0,
    rubricDeployment: 0,
    mentorNotes: "",
  },
  {
    id: "sample-cap-2",
    userId: "sample-stu-8",
    studentName: "Ananya Iyer",
    studentHandle: "ananya-cse26",
    programSlug: "machine-learning",
    title: "Campus Energy Demand Forecasting Pipeline (Scikit-Learn + FastAPI)",
    repoUrl: "https://github.com/smk-techvora-demo/campus-energy-ml",
    liveUrl: "https://campus-energy-ml.onrender.com",
    status: "pending",
    rubricArchitecture: 0,
    rubricEdgeCases: 0,
    rubricDeployment: 0,
    mentorNotes: "",
  },
]

export const DEMO_CODING_PROBLEMS = [
  {
    id: "oa-two-sum",
    title: "Pair Sum Index Finder",
    tier: "Service / Core IT",
    pattern: "Hash Map",
    difficulty: "Easy" as const,
    companies: ["TCS NQT", "Infosys"],
    status: "solved" as const,
  },
  {
    id: "oa-valid-anagram",
    title: "Valid Anagram Check",
    tier: "Service / Core IT",
    pattern: "Frequency Count",
    difficulty: "Easy" as const,
    companies: ["Wipro", "Cognizant"],
    status: "solved" as const,
  },
  {
    id: "oa-subarray-sum-k",
    title: "Subarray Sum Equals K",
    tier: "Product Core",
    pattern: "Prefix Sum",
    difficulty: "Medium" as const,
    companies: ["Amazon", "Flipkart"],
    status: "solved" as const,
  },
  {
    id: "oa-merge-intervals",
    title: "Merge Overlapping Intervals",
    tier: "Product Core",
    pattern: "Intervals",
    difficulty: "Medium" as const,
    companies: ["Microsoft", "Atlassian"],
    status: "attempted" as const,
  },
  {
    id: "oa-longest-substring",
    title: "Longest Substring Without Repeats",
    tier: "Product Core",
    pattern: "Sliding Window",
    difficulty: "Medium" as const,
    companies: ["Razorpay", "Swiggy"],
    status: "unsolved" as const,
  },
  {
    id: "oa-trapping-rain-water",
    title: "Trapping Rain Water",
    tier: "Advanced Product",
    pattern: "Two Pointers",
    difficulty: "Hard" as const,
    companies: ["Google", "Amazon"],
    status: "unsolved" as const,
  },
]

export const DEMO_DAILY_ACTIVITY: Record<string, number> = (() => {
  const out: Record<string, number> = {}
  const base = Date.UTC(2026, 11, 29)
  const offsets: Array<[number, number]> = [
    [0, 3], [1, 2], [2, 4], [3, 1], [4, 2], [5, 5],
    [8, 1], [9, 3], [10, 2], [11, 6], [14, 1], [15, 2],
    [18, 4], [19, 1], [22, 3], [23, 2], [26, 7], [29, 1],
    [33, 2], [35, 3], [36, 4], [41, 1], [44, 2], [47, 5],
    [52, 2], [58, 3], [62, 1], [67, 4], [74, 2], [81, 3],
    [89, 1], [95, 2], [103, 4], [112, 2], [120, 1], [134, 3],
    [148, 2], [160, 5], [175, 1], [192, 3], [210, 2], [228, 4],
    [255, 2], [280, 1], [310, 3], [340, 2],
  ]
  for (const [daysAgo, count] of offsets) {
    const dt = new Date(base - daysAgo * 86_400_000)
    const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`
    out[key] = count
  }
  return out
})()
