import test from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { SERVER_DIAGNOSTIC_BANK } from "../api/_lib/diagnosticBank"
import { SERVER_DEBUG_POOL } from "../api/_lib/diagnosticDebugPool"
import {
  buildStudyPlan,
  computeReadinessBand,
  computeStudentPriorContext,
  computeWeeksEta,
  countAxes,
  estimateAxisScores,
  estimateThetaMap,
  selectDebugTaskId,
  selectNextItem,
  type IrtResponse,
} from "../api/_lib/diagnosticIrt"
import { runJsDebugInVm } from "../api/_lib/codeHarness"
import { signToken, verifyToken } from "../api/_lib/diagnosticToken"
import { runSandboxedCode } from "../src/lib/codeRunner"
import {
  buildScoreTrendPoints,
  buildSmartActionLinks,
  computeAxisDeltas,
  getWeakAxesFromDiagnostic,
  isOfficialDiagnostic,
  sortDiagnosticsDesc,
} from "../src/lib/studentDiagnosticHelpers"
import type { PersistedDiagnostic } from "../src/types/lms"

const DEBUG_REF_SOLUTIONS: Record<string, Record<"python" | "javascript" | "cpp" | "java", string>> = {
  "diag-dbg-two-sum": {
    python: `def two_sum(nums, target):\n  seen = {}\n  for i, num in enumerate(nums):\n    need = target - num\n    if need in seen:\n      return [seen[need], i]\n    seen[num] = i\n  return []`,
    javascript: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
    cpp: `vector<int> twoSum(vector<int>& nums, int target) {\n  unordered_map<int, int> seen;\n  for (int i = 0; i < nums.size(); i++) {\n    int need = target - nums[i];\n    if (seen.count(need)) return {seen[need], i};\n    seen[nums[i]] = i;\n  }\n  return {};\n}`,
    java: `public int[] twoSum(int[] nums, int target) {\n  Map<Integer, Integer> seen = new HashMap<>();\n  for (int i = 0; i < nums.length; i++) {\n    int need = target - nums[i];\n    if (seen.containsKey(need)) return new int[]{seen.get(need), i};\n    seen.put(nums[i], i);\n  }\n  return new int[]{};\n}`,
  },
  "diag-dbg-valid-brackets": {
    python: `def is_valid(s):\n  stack = []\n  pairs = {")": "(", "]": "[", "}": "{"}\n  for c in s:\n    if c == "(" or c == "[" or c == "{":\n      stack.append(c)\n    else:\n      if len(stack) == 0 or stack.pop() != pairs[c]:\n        return False\n  return len(stack) == 0`,
    javascript: `function isValid(s) {\n  const stack = [];\n  const pairs = { ")": "(", "]": "[", "}": "{" };\n  for (const c of s) {\n    if (c === "(" || c === "[" || c === "{") stack.push(c);\n    else if (!stack.length || stack.pop() !== pairs[c]) return false;\n  }\n  return stack.length === 0;\n}`,
    cpp: `bool isValid(string s) {\n  vector<char> st;\n  for (int i = 0; i < s.size(); i++) {\n    char c = s[i];\n    if (c == '(' || c == '[' || c == '{') st.push_back(c);\n    else {\n      if (st.empty()) return false;\n      char top = st.back();\n      st.pop_back();\n      if ((c == ')' && top != '(') || (c == ']' && top != '[') || (c == '}' && top != '{')) return false;\n    }\n  }\n  return st.empty();\n}`,
    java: `public boolean isValid(String s) {\n  Deque<Character> st = new ArrayDeque<>();\n  for (int i = 0; i < s.length(); i++) {\n    char c = s.charAt(i);\n    if (c == '(' || c == '[' || c == '{') st.push(c);\n    else {\n      if (st.isEmpty()) return false;\n      char top = st.pop();\n      if ((c == ')' && top != '(') || (c == ']' && top != '[') || (c == '}' && top != '{')) return false;\n    }\n  }\n  return st.isEmpty();\n}`,
  },
  "diag-dbg-binary-search": {
    python: `def binary_search(nums, target):\n  l, r = 0, len(nums) - 1\n  while l <= r:\n    mid = (l + r) // 2\n    if nums[mid] == target:\n      return mid\n    elif nums[mid] < target:\n      l = mid + 1\n    else:\n      r = mid - 1\n  return -1`,
    javascript: `function binarySearch(nums, target) {\n  let l = 0, r = nums.length - 1;\n  while (l <= r) {\n    const mid = Math.floor((l + r) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) l = mid + 1;\n    else r = mid - 1;\n  }\n  return -1;\n}`,
    cpp: `int binarySearch(vector<int>& nums, int target) {\n  int l = 0, r = (int)nums.size() - 1;\n  while (l <= r) {\n    int mid = l + (r - l) / 2;\n    if (nums[mid] == target) return mid;\n    if (nums[mid] < target) l = mid + 1;\n    else r = mid - 1;\n  }\n  return -1;\n}`,
    java: `public int binarySearch(int[] nums, int target) {\n  int l = 0, r = nums.length - 1;\n  while (l <= r) {\n    int mid = l + (r - l) / 2;\n    if (nums[mid] == target) return mid;\n    if (nums[mid] < target) l = mid + 1;\n    else r = mid - 1;\n  }\n  return -1;\n}`,
  },
  "diag-dbg-sliding-window": {
    python: `def longest_unique(s):\n  last = {}\n  left = 0\n  best = 0\n  for r, ch in enumerate(s):\n    if ch in last and last[ch] >= left:\n      left = last[ch] + 1\n    last[ch] = r\n    best = max(best, r - left + 1)\n  return best`,
    javascript: `function longestUnique(s) {\n  const last = new Map();\n  let left = 0, best = 0;\n  for (let r = 0; r < s.length; r++) {\n    const ch = s[r];\n    if (last.has(ch) && last.get(ch) >= left) left = last.get(ch) + 1;\n    last.set(ch, r);\n    best = Math.max(best, r - left + 1);\n  }\n  return best;\n}`,
    cpp: `int longestUnique(string s) {\n  unordered_map<char, int> last;\n  int left = 0, best = 0;\n  for (int r = 0; r < s.size(); r++) {\n    char ch = s[r];\n    if (last.count(ch) && last[ch] >= left) left = last[ch] + 1;\n    last[ch] = r;\n    best = max(best, r - left + 1);\n  }\n  return best;\n}`,
    java: `public int longestUnique(String s) {\n  Map<Character, Integer> last = new HashMap<>();\n  int left = 0, best = 0;\n  for (int r = 0; r < s.length(); r++) {\n    char ch = s.charAt(r);\n    if (last.containsKey(ch) && last.get(ch) >= left) left = last.get(ch) + 1;\n    last.put(ch, r);\n    best = Math.max(best, r - left + 1);\n  }\n  return best;\n}`,
  },
  "diag-dbg-valid-palindrome": {
    python: `def is_palindrome(s):\n  cmap = {"A":"a","B":"b","C":"c","D":"d","E":"e","F":"f","G":"g","H":"h","I":"i","J":"j","K":"k","L":"l","M":"m","N":"n","O":"o","P":"p","Q":"q","R":"r","S":"s","T":"t","U":"u","V":"v","W":"w","X":"x","Y":"y","Z":"z","a":"a","b":"b","c":"c","d":"d","e":"e","f":"f","g":"g","h":"h","i":"i","j":"j","k":"k","l":"l","m":"m","n":"n","o":"o","p":"p","q":"q","r":"r","s":"s","t":"t","u":"u","v":"v","w":"w","x":"x","y":"y","z":"z","0":"0","1":"1","2":"2","3":"3","4":"4","5":"5","6":"6","7":"7","8":"8","9":"9"}\n  cleaned = []\n  for c in s:\n    if c in cmap:\n      cleaned.append(cmap[c])\n  l, r = 0, len(cleaned) - 1\n  while l < r:\n    if cleaned[l] != cleaned[r]:\n      return False\n    l += 1\n    r -= 1\n  return True`,
    javascript: `function isPalindrome(s) {\n  const cleaned = s.toLowerCase().replace(/[^a-z0-9]/g, "");\n  let l = 0, r = cleaned.length - 1;\n  while (l < r) {\n    if (cleaned[l] !== cleaned[r]) return false;\n    l++; r--;\n  }\n  return true;\n}`,
    cpp: `bool isPalindrome(string s) {\n  vector<char> cleaned;\n  string upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";\n  string lower = "abcdefghijklmnopqrstuvwxyz";\n  string digits = "0123456789";\n  for (int i = 0; i < s.size(); i++) {\n    char c = s[i];\n    bool added = false;\n    for (int j = 0; j < 26; j++) {\n      if (c == upper[j] || c == lower[j]) { cleaned.push_back(lower[j]); added = true; break; }\n    }\n    if (!added) {\n      for (int d = 0; d < 10; d++) { if (c == digits[d]) { cleaned.push_back(c); break; } }\n    }\n  }\n  int l = 0, r = cleaned.size() - 1;\n  while (l < r) {\n    if (cleaned[l] != cleaned[r]) return false;\n    l++; r--;\n  }\n  return true;\n}`,
    java: `public boolean isPalindrome(String s) {\n  String cleaned = s.toLowerCase();\n  String upper = "abcdefghijklmnopqrstuvwxyz0123456789";\n  String out = "";\n  for (int i = 0; i < cleaned.length(); i++) {\n    String ch = "" + cleaned.charAt(i);\n    if (upper.indexOf(ch) >= 0) out = out + ch;\n  }\n  int l = 0, r = out.length() - 1;\n  while (l < r) {\n    if (out.charAt(l) != out.charAt(r)) return false;\n    l++; r--;\n  }\n  return true;\n}`,
  },
  "diag-dbg-subarray-sum-k": {
    python: `def subarray_sum(nums, k):\n  freq = {0: 1}\n  curr = 0\n  count = 0\n  for x in nums:\n    curr += x\n    if (curr - k) in freq:\n      count += freq[curr - k]\n    if curr in freq:\n      freq[curr] = freq[curr] + 1\n    else:\n      freq[curr] = 1\n  return count`,
    javascript: `function subarraySum(nums, k) {\n  const freq = new Map([[0, 1]]);\n  let curr = 0, count = 0;\n  for (const x of nums) {\n    curr += x;\n    count += freq.get(curr - k) || 0;\n    freq.set(curr, (freq.get(curr) || 0) + 1);\n  }\n  return count;\n}`,
    cpp: `int subarraySum(vector<int>& nums, int k) {\n  unordered_map<int, int> freq;\n  freq[0] = 1;\n  int curr = 0, count = 0;\n  for (int i = 0; i < nums.size(); i++) {\n    curr += nums[i];\n    if (freq.count(curr - k)) count += freq[curr - k];\n    freq[curr] = freq.count(curr) ? freq[curr] + 1 : 1;\n  }\n  return count;\n}`,
    java: `public int subarraySum(int[] nums, int k) {\n  Map<Integer, Integer> freq = new HashMap<>();\n  freq.put(0, 1);\n  int curr = 0, count = 0;\n  for (int i = 0; i < nums.length; i++) {\n    curr += nums[i];\n    count += freq.getOrDefault(curr - k, 0);\n    freq.put(curr, freq.getOrDefault(curr, 0) + 1);\n  }\n  return count;\n}`,
  },
  "diag-dbg-max-subarray": {
    python: `def max_subarray(nums):\n  curr = nums[0]\n  best = nums[0]\n  for i in range(1, len(nums)):\n    x = nums[i]\n    curr = max(x, curr + x)\n    best = max(best, curr)\n  return best`,
    javascript: `function maxSubarray(nums) {\n  let curr = nums[0], best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    curr = Math.max(nums[i], curr + nums[i]);\n    best = Math.max(best, curr);\n  }\n  return best;\n}`,
    cpp: `int maxSubarray(vector<int>& nums) {\n  int curr = nums[0], best = nums[0];\n  for (int i = 1; i < nums.size(); i++) {\n    curr = max(nums[i], curr + nums[i]);\n    best = max(best, curr);\n  }\n  return best;\n}`,
    java: `public int maxSubarray(int[] nums) {\n  int curr = nums[0], best = nums[0];\n  for (int i = 1; i < nums.length; i++) {\n    curr = Math.max(nums[i], curr + nums[i]);\n    best = Math.max(best, curr);\n  }\n  return best;\n}`,
  },
  "diag-dbg-next-greater": {
    python: `def next_greater(nums):\n  ans = []\n  for i in range(len(nums)):\n    ans.append(-1)\n  stack = []\n  for i, x in enumerate(nums):\n    while len(stack) > 0 and x > nums[stack[len(stack) - 1]]:\n      idx = stack.pop()\n      ans[idx] = x\n    stack.append(i)\n  return ans`,
    javascript: `function nextGreater(nums) {\n  const ans = new Array(nums.length).fill(-1);\n  const stack = [];\n  for (let i = 0; i < nums.length; i++) {\n    while (stack.length && nums[i] > nums[stack[stack.length - 1]]) {\n      ans[stack.pop()] = nums[i];\n    }\n    stack.push(i);\n  }\n  return ans;\n}`,
    cpp: `vector<int> nextGreater(vector<int>& nums) {\n  vector<int> ans;\n  for (int i = 0; i < nums.size(); i++) ans.push_back(-1);\n  vector<int> st;\n  for (int i = 0; i < nums.size(); i++) {\n    while (!st.empty() && nums[i] > nums[st.back()]) {\n      ans[st.back()] = nums[i];\n      st.pop_back();\n    }\n    st.push_back(i);\n  }\n  return ans;\n}`,
    java: `public int[] nextGreater(int[] nums) {\n  int[] ans = new int[nums.length];\n  for (int i = 0; i < nums.length; i++) ans[i] = -1;\n  Deque<Integer> st = new ArrayDeque<>();\n  for (int i = 0; i < nums.length; i++) {\n    while (!st.isEmpty() && nums[i] > nums[st.peek()]) {\n      ans[st.pop()] = nums[i];\n    }\n    st.push(i);\n  }\n  return ans;\n}`,
  },
  "diag-dbg-min-subarray-len": {
    python: `def min_subarray_len(target, nums):\n  left = 0\n  total = 0\n  best = len(nums) + 1\n  for right, x in enumerate(nums):\n    total += x\n    while total >= target:\n      best = min(best, right - left + 1)\n      total -= nums[left]\n      left += 1\n  if best > len(nums):\n    return 0\n  return best`,
    javascript: `function minSubarrayLen(target, nums) {\n  let left = 0, total = 0, best = nums.length + 1;\n  for (let right = 0; right < nums.length; right++) {\n    total += nums[right];\n    while (total >= target) {\n      best = Math.min(best, right - left + 1);\n      total -= nums[left++];\n    }\n  }\n  return best > nums.length ? 0 : best;\n}`,
    cpp: `int minSubarrayLen(int target, vector<int>& nums) {\n  int left = 0, total = 0, best = (int)nums.size() + 1;\n  for (int right = 0; right < (int)nums.size(); right++) {\n    total += nums[right];\n    while (total >= target) {\n      best = min(best, right - left + 1);\n      total -= nums[left++];\n    }\n  }\n  return best > (int)nums.size() ? 0 : best;\n}`,
    java: `public int minSubarrayLen(int target, int[] nums) {\n  int left = 0, total = 0, best = nums.length + 1;\n  for (int right = 0; right < nums.length; right++) {\n    total += nums[right];\n    while (total >= target) {\n      best = Math.min(best, right - left + 1);\n      total -= nums[left++];\n    }\n  }\n  return best > nums.length ? 0 : best;\n}`,
  },
  "diag-dbg-product-except-self": {
    python: `def product_except_self(nums):\n  n = len(nums)\n  ans = []\n  for i in range(n):\n    ans.append(1)\n  prefix = 1\n  for i in range(n):\n    ans[i] = prefix\n    prefix *= nums[i]\n  suffix = 1\n  i = n - 1\n  while i >= 0:\n    ans[i] *= suffix\n    suffix *= nums[i]\n    i -= 1\n  return ans`,
    javascript: `function productExceptSelf(nums) {\n  const n = nums.length;\n  const ans = new Array(n).fill(1);\n  let prefix = 1;\n  for (let i = 0; i < n; i++) {\n    ans[i] = prefix;\n    prefix *= nums[i];\n  }\n  let suffix = 1;\n  for (let i = n - 1; i >= 0; i--) {\n    ans[i] *= suffix;\n    suffix *= nums[i];\n  }\n  return ans;\n}`,
    cpp: `vector<int> productExceptSelf(vector<int>& nums) {\n  int n = nums.size();\n  vector<int> ans;\n  for (int i = 0; i < n; i++) ans.push_back(1);\n  int prefix = 1;\n  for (int i = 0; i < n; i++) {\n    ans[i] = prefix;\n    prefix *= nums[i];\n  }\n  int suffix = 1;\n  for (int i = n - 1; i >= 0; i--) {\n    ans[i] *= suffix;\n    suffix *= nums[i];\n  }\n  return ans;\n}`,
    java: `public int[] productExceptSelf(int[] nums) {\n  int n = nums.length;\n  int[] ans = new int[n];\n  int prefix = 1;\n  for (int i = 0; i < n; i++) {\n    ans[i] = prefix;\n    prefix *= nums[i];\n  }\n  int suffix = 1;\n  for (int i = n - 1; i >= 0; i--) {\n    ans[i] *= suffix;\n    suffix *= nums[i];\n  }\n  return ans;\n}`,
  },
  "diag-dbg-house-robber": {
    python: `def rob_houses(nums):\n  prev2 = 0\n  prev1 = 0\n  for x in nums:\n    curr = max(prev1, prev2 + x)\n    prev2 = prev1\n    prev1 = curr\n  return prev1`,
    javascript: `function robHouses(nums) {\n  let prev2 = 0, prev1 = 0;\n  for (const x of nums) {\n    const curr = Math.max(prev1, prev2 + x);\n    prev2 = prev1;\n    prev1 = curr;\n  }\n  return prev1;\n}`,
    cpp: `int robHouses(vector<int>& nums) {\n  int prev2 = 0, prev1 = 0;\n  for (int i = 0; i < nums.size(); i++) {\n    int curr = max(prev1, prev2 + nums[i]);\n    prev2 = prev1;\n    prev1 = curr;\n  }\n  return prev1;\n}`,
    java: `public int robHouses(int[] nums) {\n  int prev2 = 0, prev1 = 0;\n  for (int i = 0; i < nums.length; i++) {\n    int curr = Math.max(prev1, prev2 + nums[i]);\n    prev2 = prev1;\n    prev1 = curr;\n  }\n  return prev1;\n}`,
  },
  "diag-dbg-rotated-search": {
    python: `def search_rotated(nums, target):\n  l, r = 0, len(nums) - 1\n  while l <= r:\n    mid = (l + r) // 2\n    if nums[mid] == target:\n      return mid\n    if nums[l] <= nums[mid]:\n      if nums[l] <= target and target < nums[mid]:\n        r = mid - 1\n      else:\n        l = mid + 1\n    else:\n      if nums[mid] < target and target <= nums[r]:\n        l = mid + 1\n      else:\n        r = mid - 1\n  return -1`,
    javascript: `function searchRotated(nums, target) {\n  let l = 0, r = nums.length - 1;\n  while (l <= r) {\n    const mid = Math.floor((l + r) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[l] <= nums[mid]) {\n      if (nums[l] <= target && target < nums[mid]) r = mid - 1;\n      else l = mid + 1;\n    } else {\n      if (nums[mid] < target && target <= nums[r]) l = mid + 1;\n      else r = mid - 1;\n    }\n  }\n  return -1;\n}`,
    cpp: `int searchRotated(vector<int>& nums, int target) {\n  int l = 0, r = (int)nums.size() - 1;\n  while (l <= r) {\n    int mid = l + (r - l) / 2;\n    if (nums[mid] == target) return mid;\n    if (nums[l] <= nums[mid]) {\n      if (nums[l] <= target && target < nums[mid]) r = mid - 1;\n      else l = mid + 1;\n    } else {\n      if (nums[mid] < target && target <= nums[r]) l = mid + 1;\n      else r = mid - 1;\n    }\n  }\n  return -1;\n}`,
    java: `public int searchRotated(int[] nums, int target) {\n  int l = 0, r = nums.length - 1;\n  while (l <= r) {\n    int mid = l + (r - l) / 2;\n    if (nums[mid] == target) return mid;\n    if (nums[l] <= nums[mid]) {\n      if (nums[l] <= target && target < nums[mid]) r = mid - 1;\n      else l = mid + 1;\n    } else {\n      if (nums[mid] < target && target <= nums[r]) l = mid + 1;\n      else r = mid - 1;\n    }\n  }\n  return -1;\n}`,
  },
  "diag-dbg-coin-change": {
    python: `def coin_change(coins, amount):\n  dp = []\n  for i in range(amount + 1):\n    dp.append(amount + 1)\n  dp[0] = 0\n  for a in range(1, amount + 1):\n    for c in coins:\n      if c <= a:\n        dp[a] = min(dp[a], dp[a - c] + 1)\n  if dp[amount] > amount:\n    return -1\n  return dp[amount]`,
    javascript: `function coinChange(coins, amount) {\n  const dp = new Array(amount + 1).fill(amount + 1);\n  dp[0] = 0;\n  for (let a = 1; a <= amount; a++) {\n    for (const c of coins) {\n      if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);\n    }\n  }\n  return dp[amount] > amount ? -1 : dp[amount];\n}`,
    cpp: `int coinChange(vector<int>& coins, int amount) {\n  vector<int> dp;\n  for (int i = 0; i <= amount; i++) dp.push_back(amount + 1);\n  dp[0] = 0;\n  for (int a = 1; a <= amount; a++) {\n    for (int i = 0; i < coins.size(); i++) {\n      int c = coins[i];\n      if (c <= a) dp[a] = min(dp[a], dp[a - c] + 1);\n    }\n  }\n  return dp[amount] > amount ? -1 : dp[amount];\n}`,
    java: `public int coinChange(int[] coins, int amount) {\n  int[] dp = new int[amount + 1];\n  for (int i = 0; i <= amount; i++) dp[i] = amount + 1;\n  dp[0] = 0;\n  for (int a = 1; a <= amount; a++) {\n    for (int i = 0; i < coins.length; i++) {\n      int c = coins[i];\n      if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);\n    }\n  }\n  return dp[amount] > amount ? -1 : dp[amount];\n}`,
  },
  "diag-dbg-trapping-rain": {
    python: `def trap_water(height):\n  l = 0\n  r = len(height) - 1\n  lmax = 0\n  rmax = 0\n  water = 0\n  while l < r:\n    if height[l] < height[r]:\n      if height[l] >= lmax:\n        lmax = height[l]\n      else:\n        water += lmax - height[l]\n      l += 1\n    else:\n      if height[r] >= rmax:\n        rmax = height[r]\n      else:\n        water += rmax - height[r]\n      r -= 1\n  return water`,
    javascript: `function trapWater(height) {\n  let l = 0, r = height.length - 1, lmax = 0, rmax = 0, water = 0;\n  while (l < r) {\n    if (height[l] < height[r]) {\n      if (height[l] >= lmax) lmax = height[l];\n      else water += lmax - height[l];\n      l++;\n    } else {\n      if (height[r] >= rmax) rmax = height[r];\n      else water += rmax - height[r];\n      r--;\n    }\n  }\n  return water;\n}`,
    cpp: `int trapWater(vector<int>& height) {\n  int l = 0, r = (int)height.size() - 1, lmax = 0, rmax = 0, water = 0;\n  while (l < r) {\n    if (height[l] < height[r]) {\n      if (height[l] >= lmax) lmax = height[l];\n      else water += lmax - height[l];\n      l++;\n    } else {\n      if (height[r] >= rmax) rmax = height[r];\n      else water += rmax - height[r];\n      r--;\n    }\n  }\n  return water;\n}`,
    java: `public int trapWater(int[] height) {\n  int l = 0, r = height.length - 1, lmax = 0, rmax = 0, water = 0;\n  while (l < r) {\n    if (height[l] < height[r]) {\n      if (height[l] >= lmax) lmax = height[l];\n      else water += lmax - height[l];\n      l++;\n    } else {\n      if (height[r] >= rmax) rmax = height[r];\n      else water += rmax - height[r];\n      r--;\n    }\n  }\n  return water;\n}`,
  },
}

test("diagnostic bank has 168 valid unique items balanced across 4 axes and 3 difficulties", () => {
  assert.equal(SERVER_DIAGNOSTIC_BANK.length, 168)
  const seen = new Set<string>()
  const axisDiff = new Map<string, number>()

  for (const item of SERVER_DIAGNOSTIC_BANK) {
    assert.ok(!seen.has(item.id), `Duplicate item id ${item.id}`)
    seen.add(item.id)
    assert.equal(item.options.length, 4, `Expected 4 options on ${item.id}`)
    assert.ok(
      item.options.some((o) => o.id === item.correctOptionId),
      `Correct option missing on ${item.id}`,
    )
    assert.ok(item.explanation.trim().length >= 15, `Short explanation on ${item.id}`)
    const key = `${item.axis}:${item.difficulty}`
    axisDiff.set(key, (axisDiff.get(key) ?? 0) + 1)
  }

  const expected: Record<string, Record<string, number>> = {
    problemSolving: { Easy: 12, Medium: 16, Hard: 12 },
    complexityIntuition: { Easy: 12, Medium: 16, Hard: 12 },
    codeTracing: { Easy: 12, Medium: 16, Hard: 12 },
    stackCoreCs: { Easy: 15, Medium: 21, Hard: 12 },
  }
  for (const [axis, diffs] of Object.entries(expected)) {
    for (const [diff, count] of Object.entries(diffs)) {
      assert.equal(axisDiff.get(`${axis}:${diff}`), count, `Expected ${count} items for ${axis}:${diff}`)
    }
  }
})

test("IRT MAP estimation is monotonic, bounded, and shrinks SE as items increase", () => {
  const wrongVec: IrtResponse[] = Array.from({ length: 10 }, (_, i) => ({
    id: `w${i}`,
    axis: "problemSolving",
    a: 1.0,
    b: -0.2,
    correct: false,
  }))
  const mixedVec: IrtResponse[] = wrongVec.map((r, i) => ({ ...r, correct: i % 2 === 0 }))
  const rightVec: IrtResponse[] = wrongVec.map((r) => ({ ...r, correct: true }))

  const low = estimateThetaMap(wrongVec)
  const mid = estimateThetaMap(mixedVec)
  const high = estimateThetaMap(rightVec)

  assert.ok(low.theta < mid.theta && mid.theta < high.theta)
  assert.ok(low.score < mid.score && mid.score < high.score)
  assert.ok(low.score >= 5 && high.score <= 98)

  const shortEst = estimateThetaMap(mixedVec.slice(0, 2))
  const fullEst = estimateThetaMap(mixedVec)
  assert.ok(fullEst.se < shortEst.se, "SE must decrease with more informative responses")

  assert.equal(computeReadinessBand(42), "Foundation")
  assert.equal(computeReadinessBand(65), "Assessment-Ready")
  assert.equal(computeReadinessBand(84), "Product-Ready")
  assert.equal(computeWeeksEta(85, "Product Startup / Engineering", "3rd Year"), 0)
  assert.ok(computeWeeksEta(50, "Product Startup / Engineering", "3rd Year") > 0)

  const axes = estimateAxisScores(mixedVec, mid.theta, 1)
  assert.equal(Object.keys(axes).length, 5)
  const plan = buildStudyPlan(axes, "Full-Stack / AI Role", "3rd Year")
  assert.equal(plan.length, 3)
})

test("adaptive selector covers all 4 objective axes (>=2 each) with zero repeats", () => {
  const askedIds: string[] = []
  const responses: IrtResponse[] = []
  let theta = 0

  for (let i = 0; i < 11; i++) {
    const next = selectNextItem(
      SERVER_DIAGNOSTIC_BANK,
      askedIds,
      responses,
      "Full-Stack / AI Role",
      theta,
    )
    assert.ok(next, `Missing item at step ${i}`)
    assert.ok(!askedIds.includes(next.id), `Repeated item ${next.id}`)
    askedIds.push(next.id)
    responses.push({
      id: next.id,
      axis: next.axis,
      a: next.a,
      b: next.b,
      correct: i % 2 === 0,
    })
    theta = estimateThetaMap(responses).theta
  }

  const counts = countAxes(responses)
  assert.ok(counts.problemSolving >= 2)
  assert.ok(counts.complexityIntuition >= 2)
  assert.ok(counts.codeTracing >= 2)
  assert.ok(counts.stackCoreCs >= 2)
  const pickedDebugId = selectDebugTaskId(theta, "Full-Stack / AI Role")
  assert.ok(SERVER_DEBUG_POOL.some((d) => d.id === pickedDebugId))
})

test("adaptive selector ramps gently and caps Hard questions even for all-correct runs", () => {
  for (const tier of ["Service / Mass Recruiter", "Product Startup / Engineering"] as const) {
    const askedIds: string[] = []
    const responses: IrtResponse[] = []
    const diffs: string[] = []
    let theta = 0

    for (let i = 0; i < 11; i++) {
      const next = selectNextItem(SERVER_DIAGNOSTIC_BANK, askedIds, responses, tier, theta)
      assert.ok(next)
      askedIds.push(next.id)
      diffs.push(next.difficulty)
      responses.push({ id: next.id, axis: next.axis, a: next.a, b: next.b, correct: true })
      theta = estimateThetaMap(responses).theta
    }

    assert.equal(diffs[0], "Easy", `First item for ${tier} should be Easy warm-up`)
    assert.ok(!diffs.slice(0, 3).includes("Hard"), `No Hard items in warm-up steps 0-2 for ${tier}`)
    const hardTotal = diffs.filter((d) => d === "Hard").length
    const cap = tier === "Service / Mass Recruiter" ? 2 : 3
    assert.ok(hardTotal <= cap, `Expected <=${cap} Hard items for ${tier}, got ${hardTotal}: ${diffs.join(",")}`)
  }

  // Verify 12/12 perfect run scores >= 94/100 (intuitive top-band score)
  const perfect12: IrtResponse[] = Array.from({ length: 12 }, (_, i) => ({
    id: `p${i}`,
    axis: i === 11 ? "liveDebugging" : "problemSolving",
    a: i === 11 ? 1.35 : 1.0,
    b: i === 0 ? -1.0 : i >= 9 ? 1.15 : 0.0,
    correct: true,
  }))
  assert.ok(estimateThetaMap(perfect12).score >= 94)

  // Verify step 0 randomizes across Easy warm-up items
  const firstIds = new Set<string>()
  for (let s = 0; s < 20; s++) {
    const it = selectNextItem(SERVER_DIAGNOSTIC_BANK, [], [], "Product Startup / Engineering", 0)
    assert.ok(it && it.difficulty === "Easy")
    firstIds.add(it.id)
  }
  assert.ok(firstIds.size >= 3, `Expected varied opening questions, got: ${[...firstIds].join(",")}`)
})

test("all 14 rotating debug challenges fail buggy starters and pass reference fixes across 4 languages", async () => {
  assert.equal(SERVER_DEBUG_POOL.length, 14)
  assert.equal(SERVER_DEBUG_POOL.filter((d) => d.difficulty === "Easy").length, 4)
  assert.equal(SERVER_DEBUG_POOL.filter((d) => d.difficulty === "Medium").length, 6)
  assert.equal(SERVER_DEBUG_POOL.filter((d) => d.difficulty === "Hard").length, 4)

  const failures: string[] = []
  for (const task of SERVER_DEBUG_POOL) {
    const refs = DEBUG_REF_SOLUTIONS[task.id]
    assert.ok(refs, `Missing refs for ${task.id}`)

    // Verify Node VM JS grader too
    const vmBuggy = runJsDebugInVm(task.buggyStarter.javascript, task.functionNames.javascript, task.testCases)
    if (vmBuggy.passed) failures.push(`${task.id} buggy JS passed Node VM`)
    const vmFixed = runJsDebugInVm(refs.javascript, task.functionNames.javascript, task.testCases)
    if (!vmFixed.passed) failures.push(`${task.id} fixed JS failed Node VM (${vmFixed.passedCount}/${vmFixed.totalCount}) ${vmFixed.compileError ?? ""}`)

    for (const lang of ["python", "javascript", "cpp", "java"] as const) {
      const badRes = await runSandboxedCode({
        language: lang,
        functionName: task.functionNames[lang],
        code: task.buggyStarter[lang],
        testCases: task.testCases,
      })
      if (badRes.allPassed) failures.push(`${task.id} (${lang}) buggy starter PASSED`)

      const goodRes = await runSandboxedCode({
        language: lang,
        functionName: task.functionNames[lang],
        code: refs[lang],
        testCases: task.testCases,
      })
      if (goodRes.compileError || !goodRes.allPassed) {
        failures.push(`${task.id} (${lang}) ${goodRes.passedCount}/${goodRes.totalCount} ${goodRes.compileError ?? goodRes.outcomes.filter((o) => !o.passed).map((o) => o.error ?? o.actualDisplay).join("; ")}`)
      }
    }
  }
  assert.deepEqual(failures, [])
})

test("HMAC diagnostic tokens reject tampering and expiry", () => {
  const valid = signToken({ kind: "diag_session", sid: "abc", exp: Date.now() + 60_000 })
  assert.equal(verifyToken<{ sid: string; exp: number }>(valid)?.sid, "abc")

  const tampered = valid.slice(0, -2) + (valid.endsWith("AA") ? "BB" : "AA")
  assert.equal(verifyToken(tampered), null)

  const expired = signToken({ kind: "diag_session", sid: "old", exp: Date.now() - 1000 })
  assert.equal(verifyToken(expired), null)
})

test("no file in src/ imports server-only diagnostic answer keys", () => {
  function walk(dir: string): string[] {
    const out: string[] = []
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry)
      if (statSync(full).isDirectory()) out.push(...walk(full))
      else if (/\.(ts|tsx|js|jsx)$/.test(entry)) out.push(full)
    }
    return out
  }
  for (const file of walk("src")) {
    const src = readFileSync(file, "utf8")
    assert.ok(!src.includes("diagnosticBank"), `Client file ${file} must not import diagnosticBank`)
    assert.ok(!src.includes("diagnosticDebugPool"), `Client file ${file} must not import diagnosticDebugPool`)
    assert.ok(!src.includes("_lib/bank"), `Client file ${file} must not import server bank modules`)
  }
})

test("personalized selector respects excludedIds, focus mode, axis mode, and returning-student warm-up", () => {
  // 1. Focus mode strictly pulls from requested weak axes
  const askedFocus: string[] = []
  const respFocus: IrtResponse[] = []
  for (let i = 0; i < 6; i++) {
    const item = selectNextItem(
      SERVER_DIAGNOSTIC_BANK,
      askedFocus,
      respFocus,
      "Product Startup / Engineering",
      0.1,
      () => 0.25,
      { sessionKind: "focus", focusAxes: ["codeTracing", "complexityIntuition"] },
    )
    assert.ok(item)
    assert.ok(
      item.axis === "codeTracing" || item.axis === "complexityIntuition",
      `Expected focus axis, got ${item.axis}`,
    )
    askedFocus.push(item.id)
    respFocus.push({ id: item.id, axis: item.axis, a: item.a, b: item.b, correct: i % 2 === 0 })
  }

  // 2. Axis mode strictly pulls from the single selected axis
  const askedAxis: string[] = []
  const respAxis: IrtResponse[] = []
  for (let i = 0; i < 6; i++) {
    const item = selectNextItem(
      SERVER_DIAGNOSTIC_BANK,
      askedAxis,
      respAxis,
      "Service / Mass Recruiter",
      0,
      () => 0.5,
      { sessionKind: "axis", focusAxes: ["stackCoreCs"] },
    )
    assert.ok(item)
    assert.equal(item.axis, "stackCoreCs")
    askedAxis.push(item.id)
    respAxis.push({ id: item.id, axis: item.axis, a: item.a, b: item.b, correct: true })
  }

  // 3. excludedIds avoids recent questions while still returning fresh items
  const easyIds = SERVER_DIAGNOSTIC_BANK.filter((i) => i.difficulty === "Easy").map((i) => i.id)
  const freshPick = selectNextItem(
    SERVER_DIAGNOSTIC_BANK,
    [],
    [],
    "Product Startup / Engineering",
    0,
    () => 0.1,
    { excludedIds: easyIds.slice(0, 12), sessionKind: "full" },
  )
  assert.ok(freshPick)
  assert.ok(!easyIds.slice(0, 12).includes(freshPick.id), "Should avoid recently asked excludedIds")

  // 4. Strong returning students warm up above Easy (Medium zone)
  const returningPick = selectNextItem(
    SERVER_DIAGNOSTIC_BANK,
    [],
    [],
    "Product Startup / Engineering",
    0.85,
    () => 0.3,
    { sessionKind: "full", priorTheta: 0.85 },
  )
  assert.ok(returningPick)
  assert.equal(returningPick.difficulty, "Medium")

  // 5. Debug task selector skips recently completed debug tasks and picks tier by theta
  const nextDbg = selectDebugTaskId(0, "Product Startup / Engineering", ["diag-dbg-binary-search"], () => 0)
  assert.notEqual(nextDbg, "diag-dbg-binary-search")
  const hardDbg = selectDebugTaskId(1.2, "Product Startup / Engineering", [], () => 0)
  assert.ok(
    ["diag-dbg-house-robber", "diag-dbg-rotated-search", "diag-dbg-coin-change", "diag-dbg-trapping-rain"].includes(hardDbg),
    `Expected Hard debug task for high theta, got ${hardDbg}`,
  )
})

test("computeStudentPriorContext blends attempts and practice signals cleanly", () => {
  const ctx = computeStudentPriorContext({
    attempts: [
      {
        mode: "official",
        sessionKind: "full",
        overallScore: 62,
        problemSolving: 75,
        complexityIntuition: 44,
        codeTracing: 52,
        liveDebugging: 70,
        stackReadiness: 68,
        askedIds: ["q1", "q2", "q3"],
        debugTaskId: "diag-dbg-two-sum",
        createdAtMs: 2_000_000,
      },
      {
        mode: "practice",
        sessionKind: "focus",
        overallScore: 88,
        askedIds: ["q4", "q5"],
        createdAtMs: 3_000_000,
      },
    ],
    verifiedTopicCount: 12,
    passedProblemCount: 8,
    leetcodeSolvedCount: 25,
  })

  assert.equal(ctx.priorScore, 62, "Must anchor priorScore on latest full run")
  assert.deepEqual(ctx.weakAxes, ["complexityIntuition", "codeTracing"])
  assert.ok(ctx.excludedIds.includes("q1") && ctx.excludedIds.includes("diag-dbg-two-sum"))
  assert.ok(ctx.excludedIds.includes("q4"))
  assert.equal(ctx.solvedProblems, 8)
  assert.equal(ctx.verifiedTopics, 12)
  assert.ok(ctx.priorTheta > -1.0 && ctx.priorTheta < 1.15)
})

test("studentDiagnosticHelpers sorts, detects official runs, computes deltas, and filters smart links", () => {
  const mkAttempt = (
    id: string,
    ms: number,
    overallScore: number,
    mode: "official" | "practice",
    sessionKind: "full" | "focus" | "axis",
    complexityIntuition = 50,
  ): PersistedDiagnostic => ({
    id,
    userId: "u1",
    btechYear: "3rd Year",
    targetTier: "Product Startup / Engineering",
    overallScore,
    problemSolving: 70,
    complexityIntuition,
    codeTracing: 60,
    implementationSpeed: 65,
    liveDebugging: 65,
    stackReadiness: 72,
    mode,
    sessionKind,
    recommendedSlug: "dsa",
    recommendedStageId: "dsa-s1",
    createdAt: { toMillis: () => ms } as unknown as PersistedDiagnostic["createdAt"],
  })

  const a1 = mkAttempt("a1", 1000, 52, "official", "full", 40)
  const a2 = mkAttempt("a2", 2000, 80, "practice", "focus", 80)
  const a3 = mkAttempt("a3", 3000, 68, "official", "full", 64)

  const sorted = sortDiagnosticsDesc([a1, a3, a2])
  assert.deepEqual(sorted.map((d) => d.id), ["a3", "a2", "a1"])
  assert.equal(isOfficialDiagnostic(a3), true)
  assert.equal(isOfficialDiagnostic(a2), false)
  assert.equal(getWeakAxesFromDiagnostic(a1, 1)[0], "complexityIntuition")

  const deltas = computeAxisDeltas(a3, a1)
  assert.equal(deltas.complexityIntuition, 24)
  assert.equal(deltas.problemSolving, 0)

  const trend = buildScoreTrendPoints(sorted)
  assert.deepEqual(trend.map((p) => p.id), ["a1", "a2", "a3"])
  assert.equal(trend[0].isOfficial, true)
  assert.equal(trend[1].isOfficial, false)

  const links = buildSmartActionLinks({
    latest: a1,
    passedProblemIds: new Set(["p-solved"]),
    problems: [
      { id: "p-solved", title: "Already Solved Sort", pattern: "Sorting", difficulty: "Easy" },
      { id: "p-next", title: "Binary Search Insert", pattern: "Binary Search", difficulty: "Easy" },
    ],
    completedLessonIds: new Set(["l-done"]),
    lessons: [
      { id: "l-done", title: "Finished Lesson", programSlug: "dsa", stageId: "dsa-s1" },
      { id: "l-next", title: "Big-O Deep Dive", programSlug: "dsa", stageId: "dsa-s1" },
    ],
    verifiedTopicIds: new Set(["t1", "t2"]),
    programs: [
      {
        slug: "dsa",
        shortName: "DSA",
        stages: [
          { id: "dsa-done", title: "Done Stage", topics: [{ id: "t1" }] },
          { id: "dsa-s1", title: "Complexity Stage", topics: [{ id: "t2" }, { id: "t3" }] },
        ],
      },
    ],
  })

  assert.deepEqual(links.problems.map((p) => p.title), ["Binary Search Insert"])
  assert.deepEqual(links.lessons.map((l) => l.title), ["Big-O Deep Dive"])
  assert.deepEqual(links.stages.map((s) => s.title), ["Complexity Stage"])
})
