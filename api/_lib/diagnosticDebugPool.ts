// Server-ONLY rotating pool of 4 multi-language live debugging challenges.
// Never imported by src/ client bundles.

export type DebugLang = "python" | "javascript" | "cpp" | "java"

export interface DebugTestCase {
  id: string
  label: string
  args: unknown[]
  expected: unknown
  hidden?: boolean
  compareUnordered?: boolean
}

export interface ServerDebugChallenge {
  id: string
  difficulty: "Easy" | "Medium" | "Hard"
  a: number
  b: number
  title: string
  conceptLabel: string
  prompt: string
  hint: string
  explanation: string
  roadmapSlug: "python" | "dsa"
  stageId: string
  functionNames: Record<DebugLang, string>
  buggyStarter: Record<DebugLang, string>
  testCases: DebugTestCase[]
}

export const SERVER_DEBUG_POOL: ServerDebugChallenge[] = [
  {
    id: "diag-dbg-two-sum",
    difficulty: "Easy",
    a: 1.35,
    b: -0.6,
    title: "Two Sum Indices",
    conceptLabel: "Single-Pass HashMap",
    prompt:
      "Given an integer array `nums` and an integer `target`, return indices `[i, j]` (`i < j`) of the two distinct elements that add up to `target`.",
    hint: "Store each seen number's index in a map/dictionary and check if `target - num` is already present before inserting.",
    explanation: "Checking `target - num` before inserting `num` avoids pairing an index with itself and solves it in O(N).",
    roadmapSlug: "dsa",
    stageId: "dsa-s1",
    functionNames: { python: "two_sum", javascript: "twoSum", cpp: "twoSum", java: "twoSum" },
    buggyStarter: {
      python: `def two_sum(nums, target):\n  # Write your solution here\n  return []`,
      javascript: `function twoSum(nums, target) {\n  // Write your solution here\n  return [];\n}`,
      cpp: `vector<int> twoSum(vector<int>& nums, int target) {\n  // Write your solution here\n  return {};\n}`,
      java: `public int[] twoSum(int[] nums, int target) {\n  // Write your solution here\n  return new int[]{};\n}`,
    },
    testCases: [
      { id: "d1", label: "Distinct [3, 2, 4], 6", args: [[3, 2, 4], 6], expected: [1, 2] },
      { id: "d2", label: "Duplicates [3, 3], 6", args: [[3, 3], 6], expected: [0, 1] },
      { id: "d3", label: "Hidden negative pair", args: [[-4, 1, 7, 5], 3], expected: [0, 2], hidden: true },
      { id: "d4", label: "Hidden zero pair", args: [[0, 4, 3, 0], 0], expected: [0, 3], hidden: true },
    ],
  },
  {
    id: "diag-dbg-valid-brackets",
    difficulty: "Easy",
    a: 1.35,
    b: -0.1,
    title: "Balanced Brackets",
    conceptLabel: "Stack Validation",
    prompt:
      "Given a string `s` containing only `(`, `)`, `{`, `}`, `[`, and `]`, return `true` if every opening bracket is closed in the correct order.",
    hint: "Push opening brackets onto a stack; on a closing bracket, fail immediately if the stack is empty or mismatched, and verify the stack is empty at the end.",
    explanation: "Checking both empty-stack underflow before popping and `stack.length === 0` at the end handles all edge cases.",
    roadmapSlug: "dsa",
    stageId: "dsa-s4",
    functionNames: {
      python: "is_valid",
      javascript: "isValid",
      cpp: "isValid",
      java: "isValid",
    },
    buggyStarter: {
      python: `def is_valid(s):\n  # Write your solution here\n  return False`,
      javascript: `function isValid(s) {\n  // Write your solution here\n  return false;\n}`,
      cpp: `bool isValid(string s) {\n  // Write your solution here\n  return false;\n}`,
      java: `public boolean isValid(String s) {\n  // Write your solution here\n  return false;\n}`,
    },
    testCases: [
      { id: "b1", label: 'Sample "({[]})"', args: ["({[]})"], expected: true },
      { id: "b2", label: 'Sample "([)]"', args: ["([)]"], expected: false },
      { id: "b3", label: "Hidden unmatched close", args: [")"], expected: false, hidden: true },
      { id: "b4", label: "Hidden leftover open", args: ["((("], expected: false, hidden: true },
    ],
  },
  {
    id: "diag-dbg-binary-search",
    difficulty: "Medium",
    a: 1.35,
    b: 0.25,
    title: "Binary Search Index",
    conceptLabel: "Closed-Interval Binary Search",
    prompt:
      "Given a sorted ascending array `nums` and an integer `target`, return the index of `target`, or `-1` if it does not exist.",
    hint: "Keep inclusive bounds `[l, r]`, loop while `l <= r`, and move to `mid + 1` or `mid - 1`.",
    explanation: "Using `while (l <= r)` with `l = mid + 1` and `r = mid - 1` ensures single-element windows are checked cleanly.",
    roadmapSlug: "dsa",
    stageId: "dsa-s3",
    functionNames: {
      python: "binary_search",
      javascript: "binarySearch",
      cpp: "binarySearch",
      java: "binarySearch",
    },
    buggyStarter: {
      python: `def binary_search(nums, target):\n  # Write your solution here\n  return -1`,
      javascript: `function binarySearch(nums, target) {\n  // Write your solution here\n  return -1;\n}`,
      cpp: `int binarySearch(vector<int>& nums, int target) {\n  // Write your solution here\n  return -1;\n}`,
      java: `public int binarySearch(int[] nums, int target) {\n  // Write your solution here\n  return -1;\n}`,
    },
    testCases: [
      { id: "bs1", label: "Sample [-1,0,3,5,9], 9", args: [[-1, 0, 3, 5, 9], 9], expected: 4 },
      { id: "bs2", label: "Sample [1,3,5], 2", args: [[1, 3, 5], 2], expected: -1 },
      { id: "bs3", label: "Hidden single element hit", args: [[7], 7], expected: 0, hidden: true },
      { id: "bs4", label: "Hidden target at index 0", args: [[2, 4, 6, 8], 2], expected: 0, hidden: true },
    ],
  },
  {
    id: "diag-dbg-sliding-window",
    difficulty: "Medium",
    a: 1.35,
    b: 0.75,
    title: "Longest Unique Substring",
    conceptLabel: "Sliding Window Bounds",
    prompt:
      "Given a string `s`, return the length of the longest substring with no repeating characters.",
    hint: "Track each character's last seen index and advance `left = last[ch] + 1` only when `last[ch] >= left`.",
    explanation: "Clamping `left` so it never moves backward prevents stale duplicates like in `\"abba\"` from corrupting the window.",
    roadmapSlug: "dsa",
    stageId: "dsa-s2",
    functionNames: {
      python: "longest_unique",
      javascript: "longestUnique",
      cpp: "longestUnique",
      java: "longestUnique",
    },
    buggyStarter: {
      python: `def longest_unique(s):\n  # Write your solution here\n  return 0`,
      javascript: `function longestUnique(s) {\n  // Write your solution here\n  return 0;\n}`,
      cpp: `int longestUnique(string s) {\n  // Write your solution here\n  return 0;\n}`,
      java: `public int longestUnique(String s) {\n  // Write your solution here\n  return 0;\n}`,
    },
    testCases: [
      { id: "sw1", label: 'Sample "abcabcbb"', args: ["abcabcbb"], expected: 3 },
      { id: "sw2", label: 'Sample "abba"', args: ["abba"], expected: 2 },
      { id: "sw3", label: "Hidden empty string", args: [""], expected: 0, hidden: true },
      { id: "sw4", label: "Hidden stale jump", args: ["tmmzuxt"], expected: 5, hidden: true },
    ],
  },
]
