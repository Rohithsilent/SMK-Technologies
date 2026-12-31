// Server-ONLY rotating pool of 14 multi-language live coding challenges.
// 4 Easy · 6 Medium · 4 Hard — never imported by src/ client bundles.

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
  // ── Additional Easy (2) ──
  {
    id: "diag-dbg-valid-palindrome",
    difficulty: "Easy",
    a: 1.35,
    b: -0.45,
    title: "Valid Alphanumeric Palindrome",
    conceptLabel: "Two-Pointer String Cleanup",
    prompt:
      "Given a string `s`, return `true` if it reads the same forward and backward after converting uppercase letters to lowercase and ignoring all non-alphanumeric characters.",
    hint: "Use left/right pointers, skip non-alphanumeric characters inside `while` loops, and compare lowercased characters.",
    explanation: "Two pointers validate palindromes in O(N) time and O(1) extra space without building reversed copies.",
    roadmapSlug: "dsa",
    stageId: "dsa-s2",
    functionNames: {
      python: "is_palindrome",
      javascript: "isPalindrome",
      cpp: "isPalindrome",
      java: "isPalindrome",
    },
    buggyStarter: {
      python: `def is_palindrome(s):\n  # Write your solution here\n  return False`,
      javascript: `function isPalindrome(s) {\n  // Write your solution here\n  return false;\n}`,
      cpp: `bool isPalindrome(string s) {\n  // Write your solution here\n  return false;\n}`,
      java: `public boolean isPalindrome(String s) {\n  // Write your solution here\n  return false;\n}`,
    },
    testCases: [
      { id: "vp1", label: 'Sample "A man, a plan, a canal: Panama"', args: ["A man, a plan, a canal: Panama"], expected: true },
      { id: "vp2", label: 'Sample "race a car"', args: ["race a car"], expected: false },
      { id: "vp3", label: "Hidden punctuation only", args: [".,! "], expected: true, hidden: true },
      { id: "vp4", label: "Hidden digits mismatch", args: ["0P"], expected: false, hidden: true },
    ],
  },
  {
    id: "diag-dbg-subarray-sum-k",
    difficulty: "Easy",
    a: 1.35,
    b: -0.25,
    title: "Subarray Sum Equals K",
    conceptLabel: "Prefix Sum + HashMap",
    prompt:
      "Given an integer array `nums` (may contain negatives) and an integer `k`, return the total number of contiguous subarrays whose elements sum to `k`.",
    hint: "Initialize a frequency map with `{0: 1}`. At each running prefix sum `curr`, add `freq[curr - k]` to your count before incrementing `freq[curr]`.",
    explanation: "Seeding `{0: 1}` counts subarrays starting at index 0, and hashing prefix sums handles negative numbers in O(N).",
    roadmapSlug: "dsa",
    stageId: "dsa-s3",
    functionNames: {
      python: "subarray_sum",
      javascript: "subarraySum",
      cpp: "subarraySum",
      java: "subarraySum",
    },
    buggyStarter: {
      python: `def subarray_sum(nums, k):\n  # Write your solution here\n  return 0`,
      javascript: `function subarraySum(nums, k) {\n  // Write your solution here\n  return 0;\n}`,
      cpp: `int subarraySum(vector<int>& nums, int k) {\n  // Write your solution here\n  return 0;\n}`,
      java: `public int subarraySum(int[] nums, int k) {\n  // Write your solution here\n  return 0;\n}`,
    },
    testCases: [
      { id: "sk1", label: "Sample [1,1,1], k=2", args: [[1, 1, 1], 2], expected: 2 },
      { id: "sk2", label: "Sample [1,2,3], k=3", args: [[1, 2, 3], 3], expected: 2 },
      { id: "sk3", label: "Hidden negatives", args: [[3, -1, 2, -2, 4], 2], expected: 4, hidden: true },
      { id: "sk4", label: "Hidden zero sum", args: [[0, 0, 0], 0], expected: 6, hidden: true },
    ],
  },
  // ── Additional Medium (4) ──
  {
    id: "diag-dbg-max-subarray",
    difficulty: "Medium",
    a: 1.35,
    b: 0.35,
    title: "Maximum Subarray Sum",
    conceptLabel: "Kadane's Algorithm",
    prompt:
      "Given a non-empty integer array `nums` (which may contain all negative values), return the largest possible sum of any contiguous non-empty subarray.",
    hint: "Initialize both `curr` and `best` to `nums[0]`, then for each remaining element update `curr = max(x, curr + x)` and `best = max(best, curr)`.",
    explanation: "Starting from `nums[0]` instead of `0` prevents returning `0` on all-negative inputs.",
    roadmapSlug: "dsa",
    stageId: "dsa-s1",
    functionNames: {
      python: "max_subarray",
      javascript: "maxSubarray",
      cpp: "maxSubarray",
      java: "maxSubarray",
    },
    buggyStarter: {
      python: `def max_subarray(nums):\n  # Write your solution here\n  return 0`,
      javascript: `function maxSubarray(nums) {\n  // Write your solution here\n  return 0;\n}`,
      cpp: `int maxSubarray(vector<int>& nums) {\n  // Write your solution here\n  return 0;\n}`,
      java: `public int maxSubarray(int[] nums) {\n  // Write your solution here\n  return 0;\n}`,
    },
    testCases: [
      { id: "ms1", label: "Sample [-2,1,-3,4,-1,2,1,-5,4]", args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { id: "ms2", label: "Sample [5,4,-1,7,8]", args: [[5, 4, -1, 7, 8]], expected: 23 },
      { id: "ms3", label: "Hidden all negatives", args: [[-8, -3, -6, -2, -5]], expected: -2, hidden: true },
      { id: "ms4", label: "Hidden single negative", args: [[-7]], expected: -7, hidden: true },
    ],
  },
  {
    id: "diag-dbg-next-greater",
    difficulty: "Medium",
    a: 1.35,
    b: 0.5,
    title: "Next Greater Element",
    conceptLabel: "Monotonic Decreasing Stack",
    prompt:
      "Given an integer array `nums`, return an array `ans` where `ans[i]` is the first strictly greater element to the right of `nums[i]`, or `-1` if none exists.",
    hint: "Maintain a stack of indices with decreasing values. When `nums[i] > nums[stack.top]`, pop and record `ans[popped] = nums[i]`.",
    explanation: "Each index is pushed and popped at most once, solving Next Greater Element in O(N) time.",
    roadmapSlug: "dsa",
    stageId: "dsa-s4",
    functionNames: {
      python: "next_greater",
      javascript: "nextGreater",
      cpp: "nextGreater",
      java: "nextGreater",
    },
    buggyStarter: {
      python: `def next_greater(nums):\n  # Write your solution here\n  return []`,
      javascript: `function nextGreater(nums) {\n  // Write your solution here\n  return [];\n}`,
      cpp: `vector<int> nextGreater(vector<int>& nums) {\n  // Write your solution here\n  return {};\n}`,
      java: `public int[] nextGreater(int[] nums) {\n  // Write your solution here\n  return new int[]{};\n}`,
    },
    testCases: [
      { id: "ng1", label: "Sample [2,1,2,4,3]", args: [[2, 1, 2, 4, 3]], expected: [4, 2, 4, -1, -1] },
      { id: "ng2", label: "Sample [5,4,3,2]", args: [[5, 4, 3, 2]], expected: [-1, -1, -1, -1] },
      { id: "ng3", label: "Hidden equal neighbors", args: [[3, 3, 4]], expected: [4, 4, -1], hidden: true },
      { id: "ng4", label: "Hidden single element", args: [[9]], expected: [-1], hidden: true },
    ],
  },
  {
    id: "diag-dbg-min-subarray-len",
    difficulty: "Medium",
    a: 1.35,
    b: 0.55,
    title: "Minimum Size Subarray Sum",
    conceptLabel: "Variable Sliding Window",
    prompt:
      "Given a positive integer `target` and an array of positive integers `nums`, return the minimal length of a contiguous subarray whose sum is at least `target`, or `0` if none exists.",
    hint: "Expand `right` adding `nums[right]`, then shrink `left` inside a `while (sum >= target)` loop while updating `best`.",
    explanation: "Because all numbers are positive, shrinking `left` monotonically decreases the window sum for O(N) total work.",
    roadmapSlug: "dsa",
    stageId: "dsa-s2",
    functionNames: {
      python: "min_subarray_len",
      javascript: "minSubarrayLen",
      cpp: "minSubarrayLen",
      java: "minSubarrayLen",
    },
    buggyStarter: {
      python: `def min_subarray_len(target, nums):\n  # Write your solution here\n  return 0`,
      javascript: `function minSubarrayLen(target, nums) {\n  // Write your solution here\n  return 0;\n}`,
      cpp: `int minSubarrayLen(int target, vector<int>& nums) {\n  // Write your solution here\n  return 0;\n}`,
      java: `public int minSubarrayLen(int target, int[] nums) {\n  // Write your solution here\n  return 0;\n}`,
    },
    testCases: [
      { id: "ml1", label: "Sample target=7, [2,3,1,2,4,3]", args: [7, [2, 3, 1, 2, 4, 3]], expected: 2 },
      { id: "ml2", label: "Sample target=11, [1,1,1,1]", args: [11, [1, 1, 1, 1]], expected: 0 },
      { id: "ml3", label: "Hidden exact single", args: [4, [1, 4, 4]], expected: 1, hidden: true },
      { id: "ml4", label: "Hidden full array", args: [15, [5, 1, 3, 5, 10]], expected: 2, hidden: true },
    ],
  },
  {
    id: "diag-dbg-product-except-self",
    difficulty: "Medium",
    a: 1.35,
    b: 0.65,
    title: "Product of Array Except Self",
    conceptLabel: "Prefix & Suffix Passes",
    prompt:
      "Given an integer array `nums`, return an array `ans` where `ans[i]` equals the product of all elements except `nums[i]`, without using division.",
    hint: "Fill `ans[i]` with the product of elements to the left in a forward pass, then multiply by a running `suffix` product in a backward pass.",
    explanation: "Two O(N) prefix/suffix passes handle zeros naturally and avoid division completely.",
    roadmapSlug: "dsa",
    stageId: "dsa-s1",
    functionNames: {
      python: "product_except_self",
      javascript: "productExceptSelf",
      cpp: "productExceptSelf",
      java: "productExceptSelf",
    },
    buggyStarter: {
      python: `def product_except_self(nums):\n  # Write your solution here\n  return []`,
      javascript: `function productExceptSelf(nums) {\n  // Write your solution here\n  return [];\n}`,
      cpp: `vector<int> productExceptSelf(vector<int>& nums) {\n  // Write your solution here\n  return {};\n}`,
      java: `public int[] productExceptSelf(int[] nums) {\n  // Write your solution here\n  return new int[]{};\n}`,
    },
    testCases: [
      { id: "pe1", label: "Sample [1,2,3,4]", args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { id: "pe2", label: "Sample [-1,1,0,-3,3]", args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
      { id: "pe3", label: "Hidden two zeros", args: [[0, 2, 0, 4]], expected: [0, 0, 0, 0], hidden: true },
      { id: "pe4", label: "Hidden two elements", args: [[3, 5]], expected: [5, 3], hidden: true },
    ],
  },
  // ── Hard (4) ──
  {
    id: "diag-dbg-house-robber",
    difficulty: "Hard",
    a: 1.4,
    b: 0.9,
    title: "House Robber (Non-Adjacent Sum)",
    conceptLabel: "1D Dynamic Programming",
    prompt:
      "Given an integer array `nums` of non-negative house values, return the maximum sum you can collect without picking two adjacent indices.",
    hint: "Track two rolling states `prev2` and `prev1`: for each `x`, `curr = max(prev1, prev2 + x)`.",
    explanation: "Rolling DP states capture the take/skip recurrence in O(N) time and O(1) extra space.",
    roadmapSlug: "dsa",
    stageId: "dsa-s6",
    functionNames: {
      python: "rob_houses",
      javascript: "robHouses",
      cpp: "robHouses",
      java: "robHouses",
    },
    buggyStarter: {
      python: `def rob_houses(nums):\n  # Write your solution here\n  return 0`,
      javascript: `function robHouses(nums) {\n  // Write your solution here\n  return 0;\n}`,
      cpp: `int robHouses(vector<int>& nums) {\n  // Write your solution here\n  return 0;\n}`,
      java: `public int robHouses(int[] nums) {\n  // Write your solution here\n  return 0;\n}`,
    },
    testCases: [
      { id: "hr1", label: "Sample [1,2,3,1]", args: [[1, 2, 3, 1]], expected: 4 },
      { id: "hr2", label: "Sample [2,7,9,3,1]", args: [[2, 7, 9, 3, 1]], expected: 12 },
      { id: "hr3", label: "Hidden skip two", args: [[2, 1, 1, 2]], expected: 4, hidden: true },
      { id: "hr4", label: "Hidden single house", args: [[10]], expected: 10, hidden: true },
    ],
  },
  {
    id: "diag-dbg-rotated-search",
    difficulty: "Hard",
    a: 1.4,
    b: 0.95,
    title: "Search in Rotated Sorted Array",
    conceptLabel: "Half-Sorted Binary Search",
    prompt:
      "Given a rotated ascending array `nums` of distinct integers and a `target`, return the index of `target` in O(log N) time, or `-1` if absent.",
    hint: "At each `mid`, determine which half is sorted (`nums[l] <= nums[mid]`), then check if `target` lies inside that sorted half.",
    explanation: "Using `<=` on `nums[l] <= nums[mid]` prevents misclassifying the left half when `l == mid`.",
    roadmapSlug: "dsa",
    stageId: "dsa-s3",
    functionNames: {
      python: "search_rotated",
      javascript: "searchRotated",
      cpp: "searchRotated",
      java: "searchRotated",
    },
    buggyStarter: {
      python: `def search_rotated(nums, target):\n  # Write your solution here\n  return -1`,
      javascript: `function searchRotated(nums, target) {\n  // Write your solution here\n  return -1;\n}`,
      cpp: `int searchRotated(vector<int>& nums, int target) {\n  // Write your solution here\n  return -1;\n}`,
      java: `public int searchRotated(int[] nums, int target) {\n  // Write your solution here\n  return -1;\n}`,
    },
    testCases: [
      { id: "rs1", label: "Sample [4,5,6,7,0,1,2], 0", args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
      { id: "rs2", label: "Sample [4,5,6,7,0,1,2], 3", args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1 },
      { id: "rs3", label: "Hidden two-element pivot", args: [[3, 1], 1], expected: 1, hidden: true },
      { id: "rs4", label: "Hidden single miss", args: [[1], 0], expected: -1, hidden: true },
    ],
  },
  {
    id: "diag-dbg-coin-change",
    difficulty: "Hard",
    a: 1.4,
    b: 1.05,
    title: "Minimum Coin Change",
    conceptLabel: "Unbounded Knapsack DP",
    prompt:
      "Given positive coin denominations `coins` and a target `amount`, return the fewest number of coins needed to make `amount`, or `-1` if impossible.",
    hint: "Initialize `dp` of size `amount + 1` with `amount + 1` as infinity, set `dp[0] = 0`, and relax `dp[a] = min(dp[a], dp[a - coin] + 1)`.",
    explanation: "Bottom-up DP avoids greedy failures (like coins `[1, 3, 4]` for amount `6`, where optimal is `3 + 3 = 2`).",
    roadmapSlug: "dsa",
    stageId: "dsa-s6",
    functionNames: {
      python: "coin_change",
      javascript: "coinChange",
      cpp: "coinChange",
      java: "coinChange",
    },
    buggyStarter: {
      python: `def coin_change(coins, amount):\n  # Write your solution here\n  return -1`,
      javascript: `function coinChange(coins, amount) {\n  // Write your solution here\n  return -1;\n}`,
      cpp: `int coinChange(vector<int>& coins, int amount) {\n  // Write your solution here\n  return -1;\n}`,
      java: `public int coinChange(int[] coins, int amount) {\n  // Write your solution here\n  return -1;\n}`,
    },
    testCases: [
      { id: "cc1", label: "Sample [1,2,5], amount=11", args: [[1, 2, 5], 11], expected: 3 },
      { id: "cc2", label: "Sample [2], amount=3", args: [[2], 3], expected: -1 },
      { id: "cc3", label: "Hidden non-greedy", args: [[1, 3, 4], 6], expected: 2, hidden: true },
      { id: "cc4", label: "Hidden zero amount", args: [[1, 2], 0], expected: 0, hidden: true },
    ],
  },
  {
    id: "diag-dbg-trapping-rain",
    difficulty: "Hard",
    a: 1.4,
    b: 1.15,
    title: "Trapping Rain Water",
    conceptLabel: "Two-Pointer Boundary Maxima",
    prompt:
      "Given non-negative bar heights `height`, return how many units of rainwater can be trapped between the bars after raining.",
    hint: "Keep `leftMax` and `rightMax` with two inward pointers; always advance the side with the smaller boundary height.",
    explanation: "Advancing the smaller height guarantees the opposite side can hold at least that much water, yielding O(N) time and O(1) space.",
    roadmapSlug: "dsa",
    stageId: "dsa-s2",
    functionNames: {
      python: "trap_water",
      javascript: "trapWater",
      cpp: "trapWater",
      java: "trapWater",
    },
    buggyStarter: {
      python: `def trap_water(height):\n  # Write your solution here\n  return 0`,
      javascript: `function trapWater(height) {\n  // Write your solution here\n  return 0;\n}`,
      cpp: `int trapWater(vector<int>& height) {\n  // Write your solution here\n  return 0;\n}`,
      java: `public int trapWater(int[] height) {\n  // Write your solution here\n  return 0;\n}`,
    },
    testCases: [
      { id: "tr1", label: "Sample [0,1,0,2,1,0,1,3,2,1,2,1]", args: [[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], expected: 6 },
      { id: "tr2", label: "Sample [4,2,0,3,2,5]", args: [[4, 2, 0, 3, 2, 5]], expected: 9 },
      { id: "tr3", label: "Hidden monotonic", args: [[1, 2, 3, 4]], expected: 0, hidden: true },
      { id: "tr4", label: "Hidden empty/short", args: [[5, 2]], expected: 0, hidden: true },
    ],
  },
]
