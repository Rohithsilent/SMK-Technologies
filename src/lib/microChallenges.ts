import type { RoadmapTopic } from "@/data/roadmaps"

export interface TopicMicroChallenge {
  question: string
  codeHint?: string
  options: { id: string; label: string }[]
  correctId: string
  explanation: string
}

export const CURATED_CHALLENGES: Record<string, TopicMicroChallenge> = {
  // ─── PYTHON PROGRAMMING (18 TOPICS) ───
  "py-s1-t1": {
    question: "If `a = [1, 2]` and `b = a`, followed by `b.append(3)`, what is `len(a)`?",
    codeHint: "a = [1, 2]\nb = a\nb.append(3)",
    options: [
      { id: "a", label: "2 — lists copy by value on assignment" },
      { id: "b", label: "3 — both names bind to the same mutable list object" },
      { id: "c", label: "Raises TypeError" },
    ],
    correctId: "b",
    explanation: "Python binds names to object references. Mutating `b` mutates the same list referenced by `a`.",
  },
  "py-s1-t2": {
    question: "What does `-7 // 3` evaluate to in Python 3?",
    options: [
      { id: "a", label: "-3 — floor division rounds toward negative infinity" },
      { id: "b", label: "-2 — truncates toward zero like C/Java" },
      { id: "c", label: "-2.33 — returns a floating-point quotient" },
    ],
    correctId: "a",
    explanation: "Python's `//` performs mathematical floor division toward negative infinity, unlike C/Java integer truncation.",
  },
  "py-s1-t3": {
    question: "Why prefer early guard `if` returns over deeply nested `if/else` blocks?",
    options: [
      { id: "a", label: "Guard clauses skip Python bytecode compilation" },
      { id: "b", label: "They allow mutable default parameters" },
      { id: "c", label: "They flatten indentation and handle edge cases up front" },
    ],
    correctId: "c",
    explanation: "Early guards validate empty/invalid inputs immediately, keeping the happy path readable and shallow.",
  },
  "py-s2-t1": {
    question: "When does the `else:` block attached to a Python `for` loop execute?",
    options: [
      { id: "a", label: "Only when the loop finishes normally without hitting `break`" },
      { id: "b", label: "Only when the iterable was empty" },
      { id: "c", label: "Only when `break` is triggered inside the loop" },
    ],
    correctId: "a",
    explanation: "A `for ... else` clause runs when the loop completes exhaustively without encountering `break`.",
  },
  "py-s2-t2": {
    question: "Why is repeated `s += ch` inside a large loop slower than `''.join(parts)` in Python?",
    options: [
      { id: "a", label: "Strings cannot be indexed in O(1)" },
      { id: "b", label: "Strings are immutable, so each `+=` can allocate and copy a new string" },
      { id: "c", label: "`.join()` runs in parallel threads automatically" },
    ],
    correctId: "b",
    explanation: "Accumulating chunks in a list and calling `''.join(parts)` at the end runs in linear O(N) time.",
  },
  "py-s2-t3": {
    question: "How fast does the Sieve of Eratosthenes find all primes up to N?",
    options: [
      { id: "a", label: "O(N²)" },
      { id: "b", label: "O(N log N)" },
      { id: "c", label: "O(N log log N)" },
    ],
    correctId: "c",
    explanation: "Marking multiples from each prime yields the harmonic prime sum N * Σ(1/p) = O(N log log N).",
  },
  "py-s3-t1": {
    question: "Which operation on a Python `list` of length N runs in O(N) rather than O(1)?",
    options: [
      { id: "a", label: "`arr.insert(0, val)` — shifts every existing pointer right" },
      { id: "b", label: "`arr.append(val)` — amortized dynamic array push" },
      { id: "c", label: "`arr[-1]` — direct pointer offset" },
    ],
    correctId: "a",
    explanation: "Inserting or popping at index 0 shifts N elements; use `collections.deque` for O(1) left-end pops.",
  },
  "py-s3-t2": {
    question: "Which Python structure gives O(1) average membership checks for `token in container`?",
    options: [
      { id: "a", label: "list — scans sequentially" },
      { id: "b", label: "set or dict — uses hash table buckets" },
      { id: "c", label: "tuple — immutable linear buffer" },
    ],
    correctId: "b",
    explanation: "Sets and dicts compute hashes to index directly in O(1) average time.",
  },
  "py-s3-t3": {
    question: "What is the key memory advantage of `(x * x for x in range(10**6))` over `[x * x for x in range(10**6)]`?",
    options: [
      { id: "a", label: "Generators support O(1) random slicing" },
      { id: "b", label: "Lists cannot store integers above 2³¹" },
      { id: "c", label: "A generator yields items lazily one at a time in O(1) memory" },
    ],
    correctId: "c",
    explanation: "Generator expressions compute each value on demand without materializing a million-element list.",
  },
  "py-s4-t1": {
    question: "Why is `def add_item(x, bucket=[]):` a classic Python interview bug?",
    codeHint: "def add_item(x, bucket=[]):\n  bucket.append(x)\n  return bucket",
    options: [
      { id: "a", label: "The default `[]` list is created once at `def` time and shared across all calls" },
      { id: "b", label: "Python forbids lists as function arguments" },
      { id: "c", label: "Default parameters cannot be mutated inside functions" },
    ],
    correctId: "a",
    explanation: "Default values evaluate once when the function is defined. Use `bucket=None` and initialize `[]` inside.",
  },
  "py-s4-t2": {
    question: "Which `collections` class automatically creates a fallback value like `0` or `[]` for unseen keys?",
    options: [
      { id: "a", label: "`namedtuple`" },
      { id: "b", label: "`defaultdict`" },
      { id: "c", label: "`ChainMap`" },
    ],
    correctId: "b",
    explanation: "`defaultdict(list)` or `defaultdict(int)` eliminates manual `if key not in d:` boilerplate.",
  },
  "py-s4-t3": {
    question: "Why should you avoid bare `except:` blocks in production Python?",
    options: [
      { id: "a", label: "Bare `except:` is deprecated syntax in Python 3" },
      { id: "b", label: "It breaks `finally` blocks from running" },
      { id: "c", label: "It swallows `KeyboardInterrupt` and `SystemExit`, masking real failures" },
    ],
    correctId: "c",
    explanation: "Always catch specific exception classes (e.g., `ValueError`, `KeyError`) so bugs fail loudly and safely.",
  },
  "py-s5-t1": {
    question: "Which dunder method should return an unambiguous developer-friendly representation of a class instance?",
    options: [
      { id: "a", label: "`__repr__`" },
      { id: "b", label: "`__init__`" },
      { id: "c", label: "`__call__`" },
    ],
    correctId: "a",
    explanation: "`__repr__` powers debugging output and acts as the fallback if `__str__` is not defined.",
  },
  "py-s5-t2": {
    question: "When should you favor Composition ('has-a') over deep Inheritance ('is-a')?",
    options: [
      { id: "a", label: "Only when using primitive integers" },
      { id: "b", label: "When combining independent behaviors without coupling subclasses to base internals" },
      { id: "c", label: "Composition is strictly faster in CPython bytecode" },
    ],
    correctId: "b",
    explanation: "Composition avoids fragile base-class coupling and keeps components swappable and testable.",
  },
  "py-s5-t3": {
    question: "What does the `@dataclass` decorator automatically generate for a Python class?",
    options: [
      { id: "a", label: "HTTP REST routes and JSON schemas" },
      { id: "b", label: "Asynchronous database connection pools" },
      { id: "c", label: "`__init__`, `__repr__`, and `__eq__` from type-annotated fields" },
    ],
    correctId: "c",
    explanation: "`@dataclass` removes repetitive constructor and equality boilerplate while preserving clarity.",
  },
  "py-s6-t1": {
    question: "What guarantee does `with open(path) as f:` provide even if an exception occurs?",
    options: [
      { id: "a", label: "The context manager automatically closes the file handle on exit" },
      { id: "b", label: "It caches the file permanently in RAM" },
      { id: "c", label: "It converts CSV files into dictionaries automatically" },
    ],
    correctId: "a",
    explanation: "Context managers invoke `__exit__` reliably on normal return or exception, preventing leaked descriptors.",
  },
  "py-s6-t2": {
    question: "Why must every outbound `requests.get(url)` call specify a `timeout` parameter?",
    options: [
      { id: "a", label: "HTTPS certificates fail without a timeout" },
      { id: "b", label: "Without a timeout, an unresponsive API can hang the worker thread indefinitely" },
      { id: "c", label: "JSON parsing requires a numeric timeout" },
    ],
    correctId: "b",
    explanation: "Setting `timeout=(connect, read)` ensures failing external APIs recover predictably.",
  },
  "py-s6-t3": {
    question: "In a timed campus coding test, what is the best first check when your code works locally but fails hidden tests?",
    options: [
      { id: "a", label: "Rewrite the solution in a different language" },
      { id: "b", label: "Remove all comments from the file" },
      { id: "c", label: "Verify empty inputs, single-element arrays, duplicates, and constraint bounds" },
    ],
    correctId: "c",
    explanation: "Hidden test cases almost always target boundary inputs (`N=0/1`, negatives, duplicates, max constraints).",
  },

  // ─── DATA STRUCTURES & ALGORITHMS (23 TOPICS) ───
  "dsa-s1-t1": {
    question: "For N = 10⁵ with a 1-second limit, which complexity avoids Time Limit Exceeded?",
    options: [
      { id: "a", label: "O(N²)" },
      { id: "b", label: "O(N log N) or O(N)" },
      { id: "c", label: "O(2^N)" },
    ],
    correctId: "b",
    explanation: "10⁵ squared is 10¹⁰ ops (TLE), while N log N (~1.7 × 10⁶) easily passes within ~10⁸ ops/sec.",
  },
  "dsa-s1-t2": {
    question: "A recursive DFS runs on a skewed binary tree of N nodes without allocating arrays. What is its auxiliary space?",
    options: [
      { id: "a", label: "O(N) due to recursion call stack frames" },
      { id: "b", label: "O(1) because no heap array was created" },
      { id: "c", label: "O(log N) regardless of tree shape" },
    ],
    correctId: "a",
    explanation: "Each active recursive call pushes a frame onto the call stack; a skewed tree reaches depth N.",
  },
  "dsa-s1-t3": {
    question: "What does `n & (n - 1)` compute in O(1) bit operations?",
    options: [
      { id: "a", label: "Doubles the value of `n`" },
      { id: "b", label: "Clears the lowest set `1`-bit of `n`" },
      { id: "c", label: "Reverses all 32 bits of `n`" },
    ],
    correctId: "b",
    explanation: "Brian Kernighan's identity clears the rightmost set bit, allowing power-of-two checks (`(n & (n-1)) == 0`).",
  },
  "dsa-s2-t1": {
    question: "In sorted Two Sum `[2, 7, 11, 15]` with `target = 9`, when `nums[L] + nums[R] = 17 > 9`, which pointer moves?",
    options: [
      { id: "a", label: "Move L right to increase sum" },
      { id: "b", label: "Reset both pointers" },
      { id: "c", label: "Move R left to decrease sum" },
    ],
    correctId: "c",
    explanation: "Because the array is sorted ascending, decrementing R strictly lowers the pair sum toward the target.",
  },
  "dsa-s2-t2": {
    question: "Why can variable Sliding Window fail on Subarray Sum == K when negative numbers exist?",
    options: [
      { id: "a", label: "Hash maps cannot store negative keys" },
      { id: "b", label: "Shrinking left no longer guarantees the window sum decreases monotonically" },
      { id: "c", label: "Arrays with negatives cannot be indexed from 0" },
    ],
    correctId: "b",
    explanation: "Sliding window relies on monotonic expansion/shrinking; negative elements break that invariant.",
  },
  "dsa-s2-t3": {
    question: "In Kadane's Maximum Subarray algorithm, when do you reset `curr = nums[i]` instead of `curr + nums[i]`?",
    options: [
      { id: "a", label: "Whenever `curr` from prior elements is negative (`curr + nums[i] < nums[i]`)" },
      { id: "b", label: "Whenever `nums[i]` is even" },
      { id: "c", label: "Only at the midpoint of the array" },
    ],
    correctId: "a",
    explanation: "A negative running prefix hurts any future subarray sum, so starting fresh at `nums[i]` is strictly better.",
  },
  "dsa-s3-t1": {
    question: "How can you check if two strings `s` and `t` are anagrams in O(N) time and O(1) space for lowercase ASCII?",
    options: [
      { id: "a", label: "Sort both strings in O(N log N)" },
      { id: "b", label: "Use a fixed 26-slot integer frequency array (`+1` for `s`, `-1` for `t`)" },
      { id: "c", label: "Check if both strings have the same length only" },
    ],
    correctId: "b",
    explanation: "A 26-element array is constant O(1) space and avoids sorting overhead.",
  },
  "dsa-s3-t2": {
    question: "Why initialize `prefixCount = {0: 1}` before scanning in Subarray Sum Equals K?",
    options: [
      { id: "a", label: "To count valid subarrays that start at index 0" },
      { id: "b", label: "To prevent integer overflow" },
      { id: "c", label: "To sort prefix sums automatically" },
    ],
    correctId: "a",
    explanation: "When `runningSum == k`, `runningSum - k == 0` hits `{0: 1}` and counts the prefix subarray `[0..i]`.",
  },
  "dsa-s3-t3": {
    question: "What property makes Binary Search on Answer Space (e.g., Koko Eating Bananas) valid?",
    options: [
      { id: "a", label: "The input array must already be sorted" },
      { id: "b", label: "The `canFinish(mid)` feasibility predicate flips monotonically from False to True" },
      { id: "c", label: "All elements must be powers of two" },
    ],
    correctId: "b",
    explanation: "Monotonic feasibility over candidate answers lets you binary search the minimum valid threshold in O(N log Range).",
  },
  "dsa-s4-t1": {
    question: "In Floyd's Tortoise & Hare cycle detection, why does moving one pointer back to `head` after meeting locate the cycle entry?",
    options: [
      { id: "a", label: "Fast pointer moves 3 steps at a time afterwards" },
      { id: "b", label: "The list length is always a multiple of the cycle length" },
      { id: "c", label: "Distance from `head` to entry equals distance from meeting point to entry (mod cycle length)" },
    ],
    correctId: "c",
    explanation: "Because `2(a + b) = a + b + kC`, we get `a = kC - b`, so advancing both pointers by 1 step meets at the entry.",
  },
  "dsa-s4-t2": {
    question: "Why does each index get pushed and popped at most once in a Monotonic Stack (Next Greater Element)?",
    options: [
      { id: "a", label: "Because popped elements are discarded permanently, keeping total time O(N)" },
      { id: "b", label: "Because stacks sort inputs in O(1)" },
      { id: "c", label: "Because only odd indices are pushed" },
    ],
    correctId: "a",
    explanation: "Amortized across N elements, 1 push + 1 pop per item guarantees O(N) worst-case runtime.",
  },
  "dsa-s4-t3": {
    question: "Which two data structures combine to achieve O(1) `get` and O(1) `put` in an LRU Cache?",
    options: [
      { id: "a", label: "Binary Search Tree + Stack" },
      { id: "b", label: "Hash Map (key -> node) + Doubly Linked List (recency order)" },
      { id: "c", label: "Min-Heap + Singly Linked List" },
    ],
    correctId: "b",
    explanation: "The hash map locates nodes in O(1), while the doubly linked list detaches and moves nodes to the front in O(1).",
  },
  "dsa-s5-t1": {
    question: "In a post-order DFS returning subtree height, what must a node compute before returning to its parent?",
    options: [
      { id: "a", label: "Only the root value" },
      { id: "b", label: "A BFS queue of all grandchildren" },
      { id: "c", label: "Both left and right subtree results first (`bottom-up` aggregation)" },
    ],
    correctId: "c",
    explanation: "Post-order processes children first, making it natural for height, diameter, and LCA problems.",
  },
  "dsa-s5-t2": {
    question: "Which traversal visits a Binary Search Tree's keys in strictly sorted ascending order?",
    options: [
      { id: "a", label: "In-order traversal (`Left -> Node -> Right`)" },
      { id: "b", label: "Pre-order traversal (`Node -> Left -> Right`)" },
      { id: "c", label: "Level-order BFS traversal" },
    ],
    correctId: "a",
    explanation: "Every left descendant is smaller and every right descendant is larger, so in-order emits keys sorted.",
  },
  "dsa-s5-t3": {
    question: "To find the K-th largest element in a stream of N elements, what size Min-Heap should you maintain?",
    options: [
      { id: "a", label: "Size N" },
      { id: "b", label: "Size K — the smallest of the top K elements sits at the heap root" },
      { id: "c", label: "Size log N" },
    ],
    correctId: "b",
    explanation: "Keeping a Min-Heap of size K evicts smaller values in O(log K), leaving the K-th largest on top in O(1).",
  },
  "dsa-s6-t1": {
    question: "In backtracking (e.g., Permutations / N-Queens), why must you undo state changes after the recursive call returns?",
    options: [
      { id: "a", label: "To allocate more stack memory" },
      { id: "b", label: "To reverse the output order" },
      { id: "c", label: "So sibling branches start from a clean state without leaked choices" },
    ],
    correctId: "c",
    explanation: "Choose → Explore → Unchoose restores the shared path/visited state before trying the next branch.",
  },
  "dsa-s6-t2": {
    question: "Which two properties signal that a problem can be solved with Dynamic Programming?",
    options: [
      { id: "a", label: "Overlapping subproblems + optimal substructure" },
      { id: "b", label: "Sorted input + binary tree shape" },
      { id: "c", label: "Single-pass pointer monotonicity only" },
    ],
    correctId: "a",
    explanation: "Caching overlapping subproblem states prevents exponential recomputation while building optimal solutions.",
  },
  "dsa-s6-t3": {
    question: "In 0/1 Knapsack vs. Unbounded Knapsack (1D array), why does 0/1 iterate capacity backward (`W` down to `w`)?",
    options: [
      { id: "a", label: "Backward loops run faster in CPU cache" },
      { id: "b", label: "So `dp[cap - w]` still holds the previous item's state, preventing reusing the same item twice" },
      { id: "c", label: "To handle negative item weights" },
    ],
    correctId: "b",
    explanation: "Iterating backward ensures each item contributes at most once per row; forward iteration allows unbounded reuse.",
  },
  "dsa-s7-t1": {
    question: "Why does BFS guarantee the shortest path (fewest edges) in an unweighted graph whereas DFS does not?",
    options: [
      { id: "a", label: "DFS cannot handle cycles" },
      { id: "b", label: "BFS uses less memory on sparse trees" },
      { id: "c", label: "BFS explores vertices in non-decreasing order of edge distance from the source" },
    ],
    correctId: "c",
    explanation: "BFS processes all nodes at distance `d` before any node at distance `d + 1`.",
  },
  "dsa-s7-t2": {
    question: "In Kahn's BFS Topological Sort, how do you detect a directed cycle in the graph?",
    options: [
      { id: "a", label: "Fewer than `V` vertices are popped/processed when the zero-in-degree queue empties" },
      { id: "b", label: "The initial queue contains more than 1 vertex" },
      { id: "c", label: "A vertex has out-degree 0" },
    ],
    correctId: "a",
    explanation: "Nodes inside or dependent on a cycle never reach in-degree 0, leaving `processedCount < V`.",
  },
  "dsa-s7-t3": {
    question: "Why does Dijkstra's greedy shortest-path algorithm fail when edges have negative weights?",
    options: [
      { id: "a", label: "Adjacency lists cannot store negative numbers" },
      { id: "b", label: "A finalized shortest path could later be improved by a negative edge along another route" },
      { id: "c", label: "Min-heaps cannot compare negative priorities" },
    ],
    correctId: "b",
    explanation: "Dijkstra assumes distances never decrease once popped; negative edges break that invariant (use Bellman-Ford).",
  },
  "dsa-s8-t1": {
    question: "In a 2-question campus OA, you pass 100% on Q1 and have 15 minutes left on Q2 (N <= 10⁵). What is the smartest move?",
    options: [
      { id: "a", label: "Leave Q2 completely blank if you aren't sure of O(N)" },
      { id: "b", label: "Change Q1's working solution to save 2 lines" },
      { id: "c", label: "Submit a clean brute/partial pass if short on time so partial test cases still score" },
    ],
    correctId: "c",
    explanation: "Many OAs award partial credit for smaller constraints; securing partial points beats 0 from timing out.",
  },
  "dsa-s8-t2": {
    question: "Before writing code in a live technical interview, what should you communicate first?",
    options: [
      { id: "a", label: "Clarify constraints/edge cases, state brute-force baseline, then propose optimal complexity" },
      { id: "b", label: "Start typing code silently for 10 minutes" },
      { id: "c", label: "Ask the interviewer which data structure to use" },
    ],
    correctId: "a",
    explanation: "Structured communication lets interviewers validate your approach early and prevents wasted coding.",
  },

  // ─── FULL-STACK WEB DEVELOPMENT (24 TOPICS) ───
  "web-s1-t1": {
    question: "Why use `<button type=\"button\">` instead of `<div onClick={...}>` for interactive actions?",
    options: [
      { id: "a", label: "`<div>` cannot receive CSS classes" },
      { id: "b", label: "`<button>` provides native keyboard focus, Enter/Space activation, and screen-reader semantics" },
      { id: "c", label: "`<button>` skips React re-renders" },
    ],
    correctId: "b",
    explanation: "Native semantic elements bake in keyboard navigation, focus states, and ARIA roles automatically.",
  },
  "web-s1-t2": {
    question: "With `box-sizing: border-box`, what happens to a `width: 300px` card when you add `padding: 20px`?",
    options: [
      { id: "a", label: "Total rendered width grows to `340px`" },
      { id: "b", label: "Padding is ignored on flex items" },
      { id: "c", label: "Total rendered width stays `300px` because padding and border are included inside" },
    ],
    correctId: "c",
    explanation: "`border-box` keeps layout math predictable by containing padding and borders within the declared width.",
  },
  "web-s1-t3": {
    question: "In mobile-first Tailwind CSS (`p-4 md:p-8`), when does `md:p-8` take effect?",
    options: [
      { id: "a", label: "At viewports >= `768px`, overriding the base `p-4` upward" },
      { id: "b", label: "Only on viewports below `768px`" },
      { id: "c", label: "Only in dark mode" },
    ],
    correctId: "a",
    explanation: "Tailwind uses `min-width` breakpoints, so unprefixed utilities target mobile and `md:`/`lg:` scale upward.",
  },
  "web-s2-t1": {
    question: "What makes a JavaScript closure possible after an outer function returns?",
    options: [
      { id: "a", label: "Variables are copied to `localStorage`" },
      { id: "b", label: "The inner function retains a live reference to its outer lexical environment" },
      { id: "c", label: "All variables become global properties on `window`" },
    ],
    correctId: "b",
    explanation: "Lexical scoping keeps referenced outer bindings alive in memory as long as the inner function exists.",
  },
  "web-s2-t2": {
    question: "In what order do `console.log('1')`, `setTimeout(..., 0)`, and `Promise.resolve().then(...)` run?",
    options: [
      { id: "a", label: "Sync `'1'` → `setTimeout` → `Promise.then`" },
      { id: "b", label: "`Promise.then` → Sync `'1'` → `setTimeout`" },
      { id: "c", label: "Sync `'1'` → `Promise.then` (microtask) → `setTimeout` (macrotask)" },
    ],
    correctId: "c",
    explanation: "The Event Loop drains the entire microtask queue (`Promise.then`) after the call stack empties, before macrotasks.",
  },
  "web-s2-t3": {
    question: "Why check `if (!response.ok)` after `await fetch(url)`?",
    options: [
      { id: "a", label: "`fetch` only rejects on network failures, NOT on HTTP `404` or `500` responses" },
      { id: "b", label: "`response.json()` converts `404` errors into `null` silently" },
      { id: "c", label: "Without it, CORS headers are stripped" },
    ],
    correctId: "a",
    explanation: "HTTP status 4xx/5xx resolves the `fetch` promise normally, so checking `response.ok` catches server errors.",
  },
  "web-s3-t1": {
    question: "Why shouldn't you mutate a React state array with `items.push(x); setItems(items)`?",
    options: [
      { id: "a", label: "Arrays in JSX cannot render more than 10 items" },
      { id: "b", label: "Same object reference fails `Object.is` check, so React may skip re-rendering" },
      { id: "c", label: "`push()` returns a boolean instead of an array" },
    ],
    correctId: "b",
    explanation: "Pass a new array (`setItems(prev => [...prev, x])`) so React detects the state update reliably.",
  },
  "web-s3-t2": {
    question: "What happens if a `useEffect` subscribes to a listener or timer without returning a cleanup function?",
    options: [
      { id: "a", label: "React automatically pauses all timers on navigation" },
      { id: "b", label: "State updates become synchronous" },
      { id: "c", label: "Repeated mounts leak duplicate listeners/timers and can update unmounted components" },
    ],
    correctId: "c",
    explanation: "Returning a cleanup function removes listeners, cancels `AbortController` requests, and clears intervals.",
  },
  "web-s3-t3": {
    question: "When does `useMemo` genuinely improve React rendering performance?",
    options: [
      { id: "a", label: "When caching expensive derived computations or stabilizing props passed to memoized children" },
      { id: "b", label: "On every single primitive string variable" },
      { id: "c", label: "Only inside backend Express routes" },
    ],
    correctId: "a",
    explanation: "Overusing `useMemo` on trivial expressions adds overhead; reserve it for costly transforms or stable references.",
  },
  "web-s4-t1": {
    question: "Why must a Node.js Express route handler avoid long synchronous CPU loops?",
    options: [
      { id: "a", label: "Node rejects `for` loops over 1000 iterations" },
      { id: "b", label: "Node handles requests on a single event loop thread, so blocking CPU stalls all concurrent users" },
      { id: "c", label: "Express converts CPU loops into database locks" },
    ],
    correctId: "b",
    explanation: "Keep handlers non-blocking (async I/O) and offload heavy CPU tasks to worker threads or background queues.",
  },
  "web-s4-t2": {
    question: "How does Express recognize an error-handling middleware function?",
    options: [
      { id: "a", label: "It must be named `errorMiddleware`" },
      { id: "b", label: "It is registered before `express.json()`" },
      { id: "c", label: "It declares 4 parameters: `(err, req, res, next)`" },
    ],
    correctId: "c",
    explanation: "Express checks `fn.length === 4` to route `next(err)` failures into centralized error formatting.",
  },
  "web-s4-t3": {
    question: "Why should production Express APIs avoid `cors({ origin: '*' })` when `credentials: true` is enabled?",
    options: [
      { id: "a", label: "Browsers forbid wildcard `*` origins with credentialed cookies/auth headers" },
      { id: "b", label: "`cors()` disables HTTPS on localhost" },
      { id: "c", label: "Wildcards slow down JSON parsing" },
    ],
    correctId: "a",
    explanation: "Explicitly allowlist trusted frontend origins from environment variables when sending cookies or auth credentials.",
  },
  "web-s5-t1": {
    question: "In MongoDB, when should you reference another collection by ObjectId instead of embedding an unbounded array?",
    options: [
      { id: "a", label: "Never — MongoDB does not support references" },
      { id: "b", label: "When sub-documents grow unboundedly (e.g., thousands of comments) and risk hitting the 16MB document cap" },
      { id: "c", label: "Whenever a document has more than 3 string fields" },
    ],
    correctId: "b",
    explanation: "Embed small bounded data read together; reference large or independently queried one-to-many collections.",
  },
  "web-s5-t2": {
    question: "In `.explain('executionStats')`, what signals a slow missing index on a large collection?",
    options: [
      { id: "a", label: "`IXSCAN` stage" },
      { id: "b", label: "Using `_id` equality filters" },
      { id: "c", label: "`COLLSCAN` scanning every document in the collection" },
    ],
    correctId: "c",
    explanation: "A `COLLSCAN` reads every document; creating a compound index matching filter + sort fields turns it into `IXSCAN`.",
  },
  "web-s5-t3": {
    question: "Why place `$match` as early as possible in a MongoDB Aggregation Pipeline?",
    options: [
      { id: "a", label: "It filters documents early using indexes before expensive `$group` or `$lookup` stages" },
      { id: "b", label: "`$match` fails if placed after `$project`" },
      { id: "c", label: "It automatically commits multi-document transactions" },
    ],
    correctId: "a",
    explanation: "Filtering early shrinks the document stream and lets MongoDB leverage collection indexes.",
  },
  "web-s6-t1": {
    question: "Why store passwords with `bcrypt` or `argon2` instead of plain `SHA-256`?",
    options: [
      { id: "a", label: "SHA-256 cannot hash strings longer than 16 characters" },
      { id: "b", label: "Slow adaptive hashing with per-user salts resists GPU brute-forcing and rainbow tables" },
      { id: "c", label: "bcrypt allows servers to decrypt passwords back to plain text" },
    ],
    correctId: "b",
    explanation: "SHA-256 is too fast on GPUs; adaptive work-factor algorithms like `bcrypt`/`argon2` intentionally slow guessing.",
  },
  "web-s6-t2": {
    question: "Why store refresh tokens in `HttpOnly`, `Secure`, `SameSite` cookies instead of `localStorage`?",
    options: [
      { id: "a", label: "`localStorage` cannot store strings over 100 bytes" },
      { id: "b", label: "`HttpOnly` cookies stay valid offline without a server" },
      { id: "c", label: "JavaScript cannot read `HttpOnly` cookies, protecting long-lived tokens from XSS theft" },
    ],
    correctId: "c",
    explanation: "If an XSS script runs on the page, it can exfiltrate `localStorage`, whereas `HttpOnly` cookies remain inaccessible to JS.",
  },
  "web-s6-t3": {
    question: "What is Broken Object Level Authorization (BOLA / IDOR) in an API endpoint like `GET /api/orders/:id`?",
    options: [
      { id: "a", label: "Checking only that the user is logged in, without verifying `order.userId === req.user.id`" },
      { id: "b", label: "Returning JSON instead of HTML" },
      { id: "c", label: "Using HTTPS on port 443" },
    ],
    correctId: "a",
    explanation: "Always enforce ownership or role checks (`resource.ownerId === caller.uid`) on every object read/write.",
  },
  "web-s7-t1": {
    question: "Why use React Query / SWR or centralized async state instead of manual `useEffect` fetches everywhere?",
    options: [
      { id: "a", label: "Manual `fetch` does not work with TypeScript" },
      { id: "b", label: "They handle request deduplication, caching, loading/error states, and stale revalidation automatically" },
      { id: "c", label: "They bypass CORS restrictions in the browser" },
    ],
    correctId: "b",
    explanation: "Dedicated server-state libraries eliminate race conditions and duplicate network calls across components.",
  },
  "web-s7-t2": {
    question: "Why use pre-signed S3/Cloudinary upload URLs rather than streaming huge files through your Express server?",
    options: [
      { id: "a", label: "Express cannot parse HTTP POST headers" },
      { id: "b", label: "Pre-signed URLs bypass file size limits permanently" },
      { id: "c", label: "Clients upload directly to object storage, preventing API server memory/bandwidth bottlenecks" },
    ],
    correctId: "c",
    explanation: "Direct-to-storage signed URLs keep your API lightweight while preserving server-side authorization.",
  },
  "web-s7-t3": {
    question: "What should a GitHub Actions CI pipeline run on every pull request before deploying?",
    options: [
      { id: "a", label: "Typechecking (`tsc`), linting, unit/integration tests, and production build verification" },
      { id: "b", label: "Only `git status`" },
      { id: "c", label: "Publishing `.env` files to the repository" },
    ],
    correctId: "a",
    explanation: "Automated CI gates catch broken builds, type errors, and failing tests before bad code reaches production.",
  },
  "web-s8-t1": {
    question: "What makes a capstone GitHub README stand out to engineering recruiters in 30 seconds?",
    options: [
      { id: "a", label: "Only a list of npm packages installed" },
      { id: "b", label: "Live demo link, architecture diagram, key engineering trade-offs, and local setup steps" },
      { id: "c", label: "Copying the entire `package-lock.json` into the README" },
    ],
    correctId: "b",
    explanation: "Recruiters scan for live proof, clear system boundaries, and thoughtful technical trade-offs.",
  },
  "web-s8-t2": {
    question: "When defending your full-stack project in an interview, how should you answer 'How would this scale to 10x traffic?'",
    options: [
      { id: "a", label: "Say 'Just buy a bigger server' with no specifics" },
      { id: "b", label: "Rewrite the entire frontend CSS" },
      { id: "c", label: "Identify the bottleneck (DB queries/indexes, caching, read replicas, async queues) and measure trade-offs" },
    ],
    correctId: "c",
    explanation: "Pinpointing real bottlenecks (indexing, Redis caching, rate limits, background workers) shows production maturity.",
  },

  // ─── AI & MACHINE LEARNING (20 TOPICS) ───
  "ml-s1-t1": {
    question: "Why are vectorized NumPy operations orders of magnitude faster than Python `for` loops?",
    options: [
      { id: "a", label: "Contiguous typed memory lets C/SIMD instructions run without per-element Python interpreter overhead" },
      { id: "b", label: "NumPy automatically uploads arrays to a cloud GPU" },
      { id: "c", label: "NumPy skips floating-point arithmetic" },
    ],
    correctId: "a",
    explanation: "Python loops box/unbox dynamic objects on every step; NumPy executes tight C loops over contiguous buffers.",
  },
  "ml-s1-t2": {
    question: "Why avoid `df.dropna()` blindly on every dataset with missing cells?",
    options: [
      { id: "a", label: "`dropna()` converts numeric columns into strings" },
      { id: "b", label: "Dropping rows can discard a huge fraction of training data or introduce selection bias" },
      { id: "c", label: "Pandas limits `dropna()` to 100 rows" },
    ],
    correctId: "b",
    explanation: "Inspect missingness patterns first and use domain-aware imputation or missing-indicator flags.",
  },
  "ml-s1-t3": {
    question: "When plotting a heavily skewed feature like salary or transaction amount, which plot reveals outliers clearly?",
    options: [
      { id: "a", label: "Pie chart" },
      { id: "b", label: "3D bar chart" },
      { id: "c", label: "Box plot or histogram with log-scale axis" },
    ],
    correctId: "c",
    explanation: "Box plots highlight IQR fences and tail outliers, while log-scaled histograms reveal underlying structure.",
  },
  "ml-s2-t1": {
    question: "Why must `StandardScaler().fit(...)` ONLY see `X_train` and never the combined `train + test` dataset?",
    options: [
      { id: "a", label: "Fitting on test data leaks test mean/variance into training, inflating validation metrics" },
      { id: "b", label: "Scikit-learn throws a syntax error on test sets" },
      { id: "c", label: "`StandardScaler` deletes test rows during `.fit()`" },
    ],
    correctId: "a",
    explanation: "Any parameter learned from data (scalers, imputers, encoders) must fit strictly on training folds inside a `Pipeline`.",
  },
  "ml-s2-t2": {
    question: "Which models are most sensitive to unscaled feature magnitudes (e.g., age 20–60 vs income 20,000–2,000,000)?",
    options: [
      { id: "a", label: "Random Forests and Decision Trees" },
      { id: "b", label: "Distance- and gradient-based models (KNN, SVM, Logistic/Linear Regression, Neural Nets)" },
      { id: "c", label: "XGBoost only" },
    ],
    correctId: "b",
    explanation: "Distance metrics and gradient steps are dominated by large-scale features unless normalized; trees are scale-invariant.",
  },
  "ml-s2-t3": {
    question: "Why use One-Hot Encoding instead of Label Encoding (`Red=0, Blue=1, Green=2`) for nominal categories in linear models?",
    options: [
      { id: "a", label: "One-Hot Encoding always reduces column count" },
      { id: "b", label: "Label Encoding fails on strings shorter than 3 characters" },
      { id: "c", label: "Integer labels imply a false ordinal order (`Green > Blue > Red`) that linear weights exploit wrongly" },
    ],
    correctId: "c",
    explanation: "Linear models multiply features by weights; One-Hot Encoding prevents artificial numeric ordering.",
  },
  "ml-s3-t1": {
    question: "What happens during Gradient Descent if the learning rate `α` is set much too high?",
    options: [
      { id: "a", label: "Updates overshoot the minimum and loss can oscillate or diverge to infinity" },
      { id: "b", label: "The model always finds the global optimum in 1 step" },
      { id: "c", label: "Training automatically switches to L1 regularization" },
    ],
    correctId: "a",
    explanation: "Excessive step sizes bounce across valley walls instead of converging smoothly.",
  },
  "ml-s3-t2": {
    question: "How do L1 (Lasso) and L2 (Ridge) regularization differ in practice?",
    options: [
      { id: "a", label: "L2 forces exact zero weights while L1 does not" },
      { id: "b", label: "L1 drives uninformative weights to exact 0 (feature selection); L2 shrinks all weights smoothly" },
      { id: "c", label: "Both increase training variance to overfit data" },
    ],
    correctId: "b",
    explanation: "L1's diamond penalty corners produce sparse weights, while L2 distributes shrinkage across correlated features.",
  },
  "ml-s3-t3": {
    question: "Compared to MAE, why does RMSE penalize large prediction errors more heavily?",
    options: [
      { id: "a", label: "RMSE ignores errors below 1.0" },
      { id: "b", label: "MAE only works on classification tasks" },
      { id: "c", label: "RMSE squares residuals before averaging, amplifying big outlier mistakes" },
    ],
    correctId: "c",
    explanation: "Squaring `(y - ŷ)²` makes large errors disproportionately costly, useful when big misses are unacceptable.",
  },
  "ml-s4-t1": {
    question: "What does the Sigmoid function `σ(z) = 1 / (1 + e⁻ᶻ)` output in Logistic Regression?",
    options: [
      { id: "a", label: "A calibrated probability strictly between 0 and 1" },
      { id: "b", label: "An unbounded real number from -∞ to +∞" },
      { id: "c", label: "A discrete cluster centroid index" },
    ],
    correctId: "a",
    explanation: "Sigmoid maps raw linear log-odds `z` onto `(0, 1)`, enabling cross-entropy loss optimization.",
  },
  "ml-s4-t2": {
    question: "Why can an unpruned Decision Tree with `max_depth=None` easily achieve 100% training accuracy yet fail on test data?",
    options: [
      { id: "a", label: "Decision Trees cannot handle numeric features" },
      { id: "b", label: "It memorizes noise in single-sample leaves (high variance / overfitting)" },
      { id: "c", label: "Gini impurity forces underfitting" },
    ],
    correctId: "b",
    explanation: "Controlling `max_depth`, `min_samples_leaf`, or using ensembles curbs tree overfitting.",
  },
  "ml-s4-t3": {
    question: "On a fraud detection dataset where 99.5% of transactions are legitimate, why is Accuracy a misleading metric?",
    options: [
      { id: "a", label: "Accuracy requires balanced multi-class labels to compile" },
      { id: "b", label: "Accuracy ignores true negatives" },
      { id: "c", label: "Predicting 'Not Fraud' for everything gets 99.5% accuracy while catching 0% of fraud (Recall = 0)" },
    ],
    correctId: "c",
    explanation: "Always inspect Precision, Recall, F1, and PR-AUC / ROC-AUC on imbalanced classification problems.",
  },
  "ml-s5-t1": {
    question: "Why does Random Forest combine bootstrap sampling (Bagging) with random feature subsets per split?",
    options: [
      { id: "a", label: "To decorrelate trees so averaging them slashes prediction variance" },
      { id: "b", label: "To train trees sequentially on previous residual errors" },
      { id: "c", label: "To eliminate the need for a test split" },
    ],
    correctId: "a",
    explanation: "Randomizing both rows and candidate split features prevents every tree from picking the same dominant root split.",
  },
  "ml-s5-t2": {
    question: "How does Gradient Boosting (XGBoost / LightGBM) differ fundamentally from Random Forest?",
    options: [
      { id: "a", label: "Gradient Boosting trains independent deep trees in parallel" },
      { id: "b", label: "It trains shallow trees sequentially, each correcting the residual errors of the ensemble so far" },
      { id: "c", label: "Gradient Boosting only supports unsupervised clustering" },
    ],
    correctId: "b",
    explanation: "Sequential additive residual fitting reduces bias steadily, making boosted trees dominant on tabular data.",
  },
  "ml-s5-t3": {
    question: "Why use Stratified K-Fold Cross-Validation instead of plain K-Fold on an imbalanced classifier?",
    options: [
      { id: "a", label: "Plain K-Fold takes K times longer" },
      { id: "b", label: "Stratified K-Fold drops minority class samples" },
      { id: "c", label: "Stratified folds preserve the exact class ratio across every fold" },
    ],
    correctId: "c",
    explanation: "Preserving minority class proportions ensures each validation fold gives reliable precision/recall estimates.",
  },
  "ml-s6-t1": {
    question: "Why must features be scaled before running K-Means Clustering?",
    options: [
      { id: "a", label: "K-Means relies on Euclidean distance, so large-magnitude features otherwise dominate cluster assignments" },
      { id: "b", label: "K-Means rejects values greater than 1.0" },
      { id: "c", label: "Scaling guarantees K=3 is always optimal" },
    ],
    correctId: "a",
    explanation: "Standardizing features puts every dimension on equal footing when computing centroid distances.",
  },
  "ml-s6-t2": {
    question: "What do the Principal Components produced by PCA represent?",
    options: [
      { id: "a", label: "Randomly selected raw columns" },
      { id: "b", label: "Orthogonal linear combinations of features ordered by maximum explained variance" },
      { id: "c", label: "Decision tree leaf thresholds" },
    ],
    correctId: "b",
    explanation: "PCA projects correlated features onto uncorrelated axes capturing the highest variance directions.",
  },
  "ml-s7-t1": {
    question: "Without non-linear activation functions like ReLU or GELU, what does a 10-layer neural network collapse into?",
    options: [
      { id: "a", label: "A K-Means clusterer" },
      { id: "b", label: "An exact decision forest" },
      { id: "c", label: "A single linear transformation (`W_eff · x + b_eff`), unable to learn non-linear boundaries" },
    ],
    correctId: "c",
    explanation: "Composing linear layers without non-linearities remains strictly linear regardless of depth.",
  },
  "ml-s7-t2": {
    question: "In a PyTorch training loop, why call `optimizer.zero_grad()` before `loss.backward()` on each batch?",
    options: [
      { id: "a", label: "PyTorch accumulates gradients into `.grad` by default across backward passes unless zeroed" },
      { id: "b", label: "To reset model weights back to random initialization" },
      { id: "c", label: "To switch the model into `eval()` mode" },
    ],
    correctId: "a",
    explanation: "Accumulated gradients are useful for multi-step gradient accumulation, so normal batches must zero them each step.",
  },
  "ml-s8-t1": {
    question: "What causes training-serving skew when deploying an ML model to a FastAPI endpoint?",
    options: [
      { id: "a", label: "Using JSON over HTTPS" },
      { id: "b", label: "Computing different scaling/encoding logic at inference than what was fit during training" },
      { id: "c", label: "Returning predicted probabilities rounded to 4 decimals" },
    ],
    correctId: "b",
    explanation: "Save the entire preprocessing + estimator `Pipeline` artifact together so inference uses identical transforms.",
  },
  "ml-s8-t2": {
    question: "Why load the serialized ML model once at FastAPI startup instead of inside the `/predict` route function?",
    options: [
      { id: "a", label: "FastAPI forbids `open()` inside POST handlers" },
      { id: "b", label: "Startup loading automatically retrains the model on every request" },
      { id: "c", label: "Reloading weights from disk on every request ruins latency and saturates disk I/O" },
    ],
    correctId: "c",
    explanation: "Keeping the model warm in memory (e.g., FastAPI lifespan) turns inference from seconds into milliseconds.",
  },
}

export function getMicroChallengeForTopic(topic: RoadmapTopic): TopicMicroChallenge {
  const curated = CURATED_CHALLENGES[topic.id]
  if (curated) return curated

  const keyPoint = topic.keyPoints[0] ?? topic.brief
  const secondPoint = topic.keyPoints[1] ?? topic.explanation.slice(0, 90)
  return {
    question: `Which engineering practice accurately reflects "${topic.title}" during an interview or production review?`,
    options: [
      {
        id: "a",
        label: `Ignore edge cases and skip analyzing: ${secondPoint.slice(0, 72)}`,
      },
      {
        id: "b",
        label: keyPoint,
      },
      {
        id: "c",
        label: "Always prefer brute-force nested scans regardless of input constraints",
      },
    ],
    correctId: "b",
    explanation: topic.practicalTip,
  }
}
