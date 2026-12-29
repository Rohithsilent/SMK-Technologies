export const JS_REFERENCE_SOLUTIONS: Record<string, string> = {
  // ─── Service / Core IT (20) ───
  "oa-two-sum": `function twoSum(nums, target) {
    const seen = new Map();
    for (let i = 0; i < nums.length; i++) {
      const need = target - nums[i];
      if (seen.has(need)) return [seen.get(need), i];
      seen.set(nums[i], i);
    }
    return [];
  }`,
  "oa-max-subarray": `function maxSubArray(nums) {
    let best = nums[0], curr = nums[0];
    for (let i = 1; i < nums.length; i++) {
      curr = Math.max(nums[i], curr + nums[i]);
      best = Math.max(best, curr);
    }
    return best;
  }`,
  "oa-valid-palindrome": `function isPalindrome(s) {
    const cleaned = s.toLowerCase().replace(/[^a-z0-9]/g, "");
    let l = 0, r = cleaned.length - 1;
    while (l < r) {
      if (cleaned[l] !== cleaned[r]) return false;
      l++; r--;
    }
    return true;
  }`,
  "oa-valid-anagram": `function isAnagram(s, t) {
    if (s.length !== t.length) return false;
    const counts = {};
    for (const c of s) counts[c] = (counts[c] || 0) + 1;
    for (const c of t) {
      if (!counts[c]) return false;
      counts[c]--;
    }
    return true;
  }`,
  "oa-move-zeros": `function moveZeros(nums) {
    const out = nums.filter((x) => x !== 0);
    while (out.length < nums.length) out.push(0);
    return out;
  }`,
  "oa-best-time-stock": `function maxProfit(prices) {
    let minP = Infinity, best = 0;
    for (const p of prices) {
      if (p < minP) minP = p;
      else best = Math.max(best, p - minP);
    }
    return best;
  }`,
  "oa-contains-duplicate": `function containsDuplicate(nums) {
    return new Set(nums).size !== nums.length;
  }`,
  "oa-majority-element": `function majorityElement(nums) {
    let cand = 0, count = 0;
    for (const x of nums) {
      if (count === 0) cand = x;
      count += x === cand ? 1 : -1;
    }
    return cand;
  }`,
  "oa-array-leaders": `function arrayLeaders(nums) {
    const out = [];
    let maxRight = -Infinity;
    for (let i = nums.length - 1; i >= 0; i--) {
      if (nums[i] >= maxRight) {
        out.push(nums[i]);
        maxRight = nums[i];
      }
    }
    return out.reverse();
  }`,
  "oa-rotate-array": `function rotateArray(nums, k) {
    const n = nums.length;
    if (n === 0) return [];
    const r = ((k % n) + n) % n;
    return nums.slice(n - r).concat(nums.slice(0, n - r));
  }`,
  "oa-missing-number": `function missingNumber(nums) {
    const n = nums.length;
    const expected = (n * (n + 1)) / 2;
    const actual = nums.reduce((a, b) => a + b, 0);
    return expected - actual;
  }`,
  "oa-single-number": `function singleNumber(nums) {
    let x = 0;
    for (const n of nums) x ^= n;
    return x;
  }`,
  "oa-first-unique-char": `function firstUniqueChar(s) {
    const freq = {};
    for (const c of s) freq[c] = (freq[c] || 0) + 1;
    for (let i = 0; i < s.length; i++) if (freq[s[i]] === 1) return i;
    return -1;
  }`,
  "oa-longest-common-prefix": `function longestCommonPrefix(strs) {
    if (strs.length === 0) return "";
    let prefix = strs[0];
    for (let i = 1; i < strs.length; i++) {
      while (!strs[i].startsWith(prefix)) {
        prefix = prefix.slice(0, -1);
        if (!prefix) return "";
      }
    }
    return prefix;
  }`,
  "oa-string-compression": `function compressString(s) {
    if (!s) return "";
    let out = "", i = 0;
    while (i < s.length) {
      let j = i;
      while (j < s.length && s[j] === s[i]) j++;
      const count = j - i;
      out += s[i] + (count > 1 ? String(count) : "");
      i = j;
    }
    return out;
  }`,
  "oa-valid-parentheses": `function isValidBrackets(s) {
    const stack = [];
    const map = { ")": "(", "]": "[", "}": "{" };
    for (const c of s) {
      if (c === "(" || c === "[" || c === "{") stack.push(c);
      else if (stack.pop() !== map[c]) return false;
    }
    return stack.length === 0;
  }`,
  "oa-roman-to-int": `function romanToInt(s) {
    const val = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
    let total = 0;
    for (let i = 0; i < s.length; i++) {
      const curr = val[s[i]], next = val[s[i + 1]] || 0;
      total += curr < next ? -curr : curr;
    }
    return total;
  }`,
  "oa-count-primes": `function countPrimes(n) {
    if (n <= 2) return 0;
    const isPrime = new Array(n).fill(true);
    isPrime[0] = false; isPrime[1] = false;
    for (let i = 2; i * i < n; i++) {
      if (isPrime[i]) {
        for (let j = i * i; j < n; j += i) isPrime[j] = false;
      }
    }
    return isPrime.filter(Boolean).length;
  }`,
  "oa-spiral-matrix": `function spiralOrder(matrix) {
    const out = [];
    if (!matrix.length) return out;
    let top = 0, bottom = matrix.length - 1, left = 0, right = matrix[0].length - 1;
    while (top <= bottom && left <= right) {
      for (let c = left; c <= right; c++) out.push(matrix[top][c]);
      top++;
      for (let r = top; r <= bottom; r++) out.push(matrix[r][right]);
      right--;
      if (top <= bottom) {
        for (let c = right; c >= left; c--) out.push(matrix[bottom][c]);
        bottom--;
      }
      if (left <= right) {
        for (let r = bottom; r >= top; r--) out.push(matrix[r][left]);
        left++;
      }
    }
    return out;
  }`,
  "oa-rotate-matrix-sum": `function diagonalSum(mat) {
    const n = mat.length;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      sum += mat[i][i];
      if (i !== n - 1 - i) sum += mat[i][n - 1 - i];
    }
    return sum;
  }`,

  // ─── Product Core (25) ───
  "oa-subarray-sum-k": `function subarraySum(nums, k) {
    const freq = new Map([[0, 1]]);
    let prefix = 0, count = 0;
    for (const num of nums) {
      prefix += num;
      count += freq.get(prefix - k) || 0;
      freq.set(prefix, (freq.get(prefix) || 0) + 1);
    }
    return count;
  }`,
  "oa-longest-unique-substr": `function longestUnique(s) {
    const last = new Map();
    let left = 0, best = 0;
    for (let r = 0; r < s.length; r++) {
      const ch = s[r];
      if (last.has(ch) && last.get(ch) >= left) left = last.get(ch) + 1;
      last.set(ch, r);
      best = Math.max(best, r - left + 1);
    }
    return best;
  }`,
  "oa-binary-search": `function binarySearch(nums, target) {
    let l = 0, r = nums.length - 1;
    while (l <= r) {
      const m = (l + r) >> 1;
      if (nums[m] === target) return m;
      if (nums[m] < target) l = m + 1;
      else r = m - 1;
    }
    return -1;
  }`,
  "oa-search-rotated": `function searchRotated(nums, target) {
    let l = 0, r = nums.length - 1;
    while (l <= r) {
      const m = (l + r) >> 1;
      if (nums[m] === target) return m;
      if (nums[l] <= nums[m]) {
        if (nums[l] <= target && target < nums[m]) r = m - 1;
        else l = m + 1;
      } else {
        if (nums[m] < target && target <= nums[r]) l = m + 1;
        else r = m - 1;
      }
    }
    return -1;
  }`,
  "oa-koko-bananas": `function minEatingSpeed(piles, h) {
    let l = 1, r = Math.max(...piles);
    while (l < r) {
      const m = (l + r) >> 1;
      let hours = 0;
      for (const p of piles) hours += Math.ceil(p / m);
      if (hours <= h) r = m;
      else l = m + 1;
    }
    return l;
  }`,
  "oa-find-peak": `function findPeakElement(nums) {
    let l = 0, r = nums.length - 1;
    while (l < r) {
      const m = (l + r) >> 1;
      if (nums[m] > nums[m + 1]) r = m;
      else l = m + 1;
    }
    return l;
  }`,
  "oa-two-sum-sorted": `function twoSumSorted(nums, target) {
    let l = 0, r = nums.length - 1;
    while (l < r) {
      const s = nums[l] + nums[r];
      if (s === target) return [l + 1, r + 1];
      if (s < target) l++;
      else r--;
    }
    return [];
  }`,
  "oa-three-sum": `function threeSum(nums) {
    const arr = [...nums].sort((a, b) => a - b);
    const out = [];
    for (let i = 0; i < arr.length - 2; i++) {
      if (i > 0 && arr[i] === arr[i - 1]) continue;
      let l = i + 1, r = arr.length - 1;
      while (l < r) {
        const s = arr[i] + arr[l] + arr[r];
        if (s === 0) {
          out.push([arr[i], arr[l], arr[r]]);
          while (l < r && arr[l] === arr[l + 1]) l++;
          while (l < r && arr[r] === arr[r - 1]) r--;
          l++; r--;
        } else if (s < 0) l++;
        else r--;
      }
    }
    return out;
  }`,
  "oa-container-water": `function maxArea(height) {
    let l = 0, r = height.length - 1, best = 0;
    while (l < r) {
      best = Math.max(best, Math.min(height[l], height[r]) * (r - l));
      if (height[l] < height[r]) l++;
      else r--;
    }
    return best;
  }`,
  "oa-trapping-rain": `function trapWater(height) {
    let l = 0, r = height.length - 1, lMax = 0, rMax = 0, water = 0;
    while (l < r) {
      if (height[l] < height[r]) {
        if (height[l] >= lMax) lMax = height[l];
        else water += lMax - height[l];
        l++;
      } else {
        if (height[r] >= rMax) rMax = height[r];
        else water += rMax - height[r];
        r--;
      }
    }
    return water;
  }`,
  "oa-product-except-self": `function productExceptSelf(nums) {
    const n = nums.length;
    const out = new Array(n).fill(1);
    let prefix = 1;
    for (let i = 0; i < n; i++) {
      out[i] = prefix;
      prefix *= nums[i];
    }
    let suffix = 1;
    for (let i = n - 1; i >= 0; i--) {
      out[i] *= suffix;
      suffix *= nums[i];
    }
    return out.map((v) => (Object.is(v, -0) ? 0 : v));
  }`,
  "oa-group-anagrams": `function groupAnagrams(strs) {
    const map = new Map();
    for (const s of strs) {
      const key = s.split("").sort().join("");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(s);
    }
    return Array.from(map.values());
  }`,
  "oa-longest-consec": `function longestConsecutive(nums) {
    const set = new Set(nums);
    let best = 0;
    for (const x of set) {
      if (!set.has(x - 1)) {
        let len = 1;
        while (set.has(x + len)) len++;
        best = Math.max(best, len);
      }
    }
    return best;
  }`,
  "oa-merge-intervals": `function mergeIntervals(intervals) {
    if (!intervals.length) return [];
    const sorted = intervals.map((x) => [...x]).sort((a, b) => a[0] - b[0]);
    const out = [sorted[0]];
    for (let i = 1; i < sorted.length; i++) {
      const last = out[out.length - 1];
      if (sorted[i][0] <= last[1]) last[1] = Math.max(last[1], sorted[i][1]);
      else out.push(sorted[i]);
    }
    return out;
  }`,
  "oa-insert-interval": `function insertInterval(intervals, newInterval) {
    const out = [];
    let i = 0, [ns, ne] = newInterval;
    while (i < intervals.length && intervals[i][1] < ns) out.push(intervals[i++]);
    while (i < intervals.length && intervals[i][0] <= ne) {
      ns = Math.min(ns, intervals[i][0]);
      ne = Math.max(ne, intervals[i][1]);
      i++;
    }
    out.push([ns, ne]);
    while (i < intervals.length) out.push(intervals[i++]);
    return out;
  }`,
  "oa-meeting-rooms-min": `function minMeetingRooms(intervals) {
    const starts = intervals.map((x) => x[0]).sort((a, b) => a - b);
    const ends = intervals.map((x) => x[1]).sort((a, b) => a - b);
    let used = 0, maxUsed = 0, j = 0;
    for (let i = 0; i < starts.length; i++) {
      if (starts[i] < ends[j]) used++;
      else j++;
      maxUsed = Math.max(maxUsed, used);
    }
    return maxUsed;
  }`,
  "oa-daily-temperatures": `function dailyTemperatures(temps) {
    const n = temps.length, out = new Array(n).fill(0), stack = [];
    for (let i = 0; i < n; i++) {
      while (stack.length && temps[i] > temps[stack[stack.length - 1]]) {
        const idx = stack.pop();
        out[idx] = i - idx;
      }
      stack.push(i);
    }
    return out;
  }`,
  "oa-next-greater": `function nextGreater(nums) {
    const n = nums.length, out = new Array(n).fill(-1), stack = [];
    for (let i = 0; i < n; i++) {
      while (stack.length && nums[i] > nums[stack[stack.length - 1]]) {
        out[stack.pop()] = nums[i];
      }
      stack.push(i);
    }
    return out;
  }`,
  "oa-min-window-sub": `function minWindow(s, t) {
    if (!t || s.length < t.length) return "";
    const need = new Map();
    for (const c of t) need.set(c, (need.get(c) || 0) + 1);
    let have = 0, required = need.size, l = 0, bestLen = Infinity, bestStart = 0;
    const win = new Map();
    for (let r = 0; r < s.length; r++) {
      const c = s[r];
      win.set(c, (win.get(c) || 0) + 1);
      if (need.has(c) && win.get(c) === need.get(c)) have++;
      while (have === required) {
        if (r - l + 1 < bestLen) {
          bestLen = r - l + 1;
          bestStart = l;
        }
        const lc = s[l++];
        win.set(lc, win.get(lc) - 1);
        if (need.has(lc) && win.get(lc) < need.get(lc)) have--;
      }
    }
    return bestLen === Infinity ? "" : s.slice(bestStart, bestStart + bestLen);
  }`,
  "oa-sliding-max-k": `function maxSumK(nums, k) {
    let sum = 0;
    for (let i = 0; i < k; i++) sum += nums[i];
    let best = sum;
    for (let i = k; i < nums.length; i++) {
      sum += nums[i] - nums[i - k];
      if (sum > best) best = sum;
    }
    return best;
  }`,
  "oa-gas-station": `function canCompleteCircuit(gas, cost) {
    let total = 0, tank = 0, start = 0;
    for (let i = 0; i < gas.length; i++) {
      const diff = gas[i] - cost[i];
      total += diff;
      tank += diff;
      if (tank < 0) {
        start = i + 1;
        tank = 0;
      }
    }
    return total >= 0 ? start : -1;
  }`,
  "oa-jump-game": `function canJump(nums) {
    let reach = 0;
    for (let i = 0; i < nums.length; i++) {
      if (i > reach) return false;
      reach = Math.max(reach, i + nums[i]);
    }
    return true;
  }`,
  "oa-jump-game-ii": `function minJumps(nums) {
    let jumps = 0, currEnd = 0, farthest = 0;
    for (let i = 0; i < nums.length - 1; i++) {
      farthest = Math.max(farthest, i + nums[i]);
      if (i === currEnd) {
        jumps++;
        currEnd = farthest;
      }
    }
    return jumps;
  }`,
  "oa-sort-colors": `function sortColors(nums) {
    const arr = [...nums];
    let l = 0, m = 0, r = arr.length - 1;
    while (m <= r) {
      if (arr[m] === 0) { [arr[l], arr[m]] = [arr[m], arr[l]]; l++; m++; }
      else if (arr[m] === 1) m++;
      else { [arr[m], arr[r]] = [arr[r], arr[m]]; r--; }
    }
    return arr;
  }`,
  "oa-stock-ii": `function maxProfitMulti(prices) {
    let profit = 0;
    for (let i = 1; i < prices.length; i++) {
      if (prices[i] > prices[i - 1]) profit += prices[i] - prices[i - 1];
    }
    return profit;
  }`,

  // ─── Advanced Product (15) ───
  "oa-climbing-stairs": `function climbStairs(n) {
    if (n <= 2) return n;
    let a = 1, b = 2;
    for (let i = 3; i <= n; i++) { const c = a + b; a = b; b = c; }
    return b;
  }`,
  "oa-house-robber": `function houseRobber(nums) {
    let prev2 = 0, prev1 = 0;
    for (const x of nums) {
      const next = Math.max(prev1, prev2 + x);
      prev2 = prev1;
      prev1 = next;
    }
    return prev1;
  }`,
  "oa-coin-change": `function coinChange(coins, amount) {
    const dp = new Array(amount + 1).fill(Infinity);
    dp[0] = 0;
    for (let a = 1; a <= amount; a++) {
      for (const c of coins) {
        if (c <= a && dp[a - c] + 1 < dp[a]) dp[a] = dp[a - c] + 1;
      }
    }
    return dp[amount] === Infinity ? -1 : dp[amount];
  }`,
  "oa-lis": `function lengthOfLIS(nums) {
    const tails = [];
    for (const x of nums) {
      let l = 0, r = tails.length;
      while (l < r) {
        const m = (l + r) >> 1;
        if (tails[m] < x) l = m + 1;
        else r = m;
      }
      tails[l] = x;
    }
    return tails.length;
  }`,
  "oa-lcs": `function longestCommonSubseq(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
        else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
    return dp[m][n];
  }`,
  "oa-edit-distance": `function editDistance(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, (_, i) =>
      Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
    );
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
        else dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }`,
  "oa-unique-paths": `function uniquePaths(m, n) {
    const dp = new Array(n).fill(1);
    for (let i = 1; i < m; i++) {
      for (let j = 1; j < n; j++) dp[j] += dp[j - 1];
    }
    return dp[n - 1];
  }`,
  "oa-word-break": `function wordBreak(s, wordDict) {
    const dict = new Set(wordDict);
    const dp = new Array(s.length + 1).fill(false);
    dp[0] = true;
    for (let i = 1; i <= s.length; i++) {
      for (let j = 0; j < i; j++) {
        if (dp[j] && dict.has(s.slice(j, i))) {
          dp[i] = true;
          break;
        }
      }
    }
    return dp[s.length];
  }`,
  "oa-partition-subset": `function canPartition(nums) {
    const total = nums.reduce((a, b) => a + b, 0);
    if (total % 2 !== 0) return false;
    const target = total / 2;
    const dp = new Array(target + 1).fill(false);
    dp[0] = true;
    for (const x of nums) {
      for (let s = target; s >= x; s--) {
        if (dp[s - x]) dp[s] = true;
      }
    }
    return dp[target];
  }`,
  "oa-number-islands": `function numIslands(grid) {
    if (!grid.length) return 0;
    const g = grid.map((r) => [...r]);
    const rows = g.length, cols = g[0].length;
    let count = 0;
    function dfs(r, c) {
      if (r < 0 || c < 0 || r >= rows || c >= cols || g[r][c] !== 1) return;
      g[r][c] = 0;
      dfs(r + 1, c); dfs(r - 1, c); dfs(r, c + 1); dfs(r, c - 1);
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (g[r][c] === 1) { count++; dfs(r, c); }
      }
    }
    return count;
  }`,
  "oa-rotting-oranges": `function orangesRotting(grid) {
    const g = grid.map((r) => [...r]);
    const rows = g.length, cols = g[0].length;
    const q = [];
    let fresh = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (g[r][c] === 2) q.push([r, c, 0]);
        else if (g[r][c] === 1) fresh++;
      }
    }
    let minutes = 0, head = 0;
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    while (head < q.length) {
      const [r, c, t] = q[head++];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && g[nr][nc] === 1) {
          g[nr][nc] = 2;
          fresh--;
          minutes = t + 1;
          q.push([nr, nc, t + 1]);
        }
      }
    }
    return fresh === 0 ? minutes : -1;
  }`,
  "oa-course-schedule": `function canFinish(numCourses, prerequisites) {
    const adj = Array.from({ length: numCourses }, () => []);
    const indeg = new Array(numCourses).fill(0);
    for (const [a, b] of prerequisites) {
      adj[b].push(a);
      indeg[a]++;
    }
    const q = [];
    for (let i = 0; i < numCourses; i++) if (indeg[i] === 0) q.push(i);
    let done = 0;
    while (q.length) {
      const u = q.shift();
      done++;
      for (const v of adj[u]) {
        indeg[v]--;
        if (indeg[v] === 0) q.push(v);
      }
    }
    return done === numCourses;
  }`,
  "oa-network-delay": `function networkDelayTime(times, n, k) {
    const dist = new Array(n + 1).fill(Infinity);
    dist[k] = 0;
    for (let i = 0; i < n - 1; i++) {
      let changed = false;
      for (const [u, v, w] of times) {
        if (dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
          changed = true;
        }
      }
      if (!changed) break;
    }
    let best = 0;
    for (let i = 1; i <= n; i++) {
      if (dist[i] === Infinity) return -1;
      if (dist[i] > best) best = dist[i];
    }
    return best;
  }`,
  "oa-kth-largest": `function findKthLargest(nums, k) {
    return [...nums].sort((a, b) => b - a)[k - 1];
  }`,
  "oa-largest-rectangle": `function largestRectangle(heights) {
    const stack = [];
    let best = 0;
    for (let i = 0; i <= heights.length; i++) {
      const h = i === heights.length ? 0 : heights[i];
      while (stack.length && h < heights[stack[stack.length - 1]]) {
        const height = heights[stack.pop()];
        const width = stack.length === 0 ? i : i - stack[stack.length - 1] - 1;
        best = Math.max(best, height * width);
      }
      stack.push(i);
    }
    return best;
  }`,
}
