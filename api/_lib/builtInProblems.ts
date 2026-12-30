// Auto-generated server-only built-in OA test bank (zero @/ aliases).
// Keeps /api/oa/submit authoritative for all 60 built-in problems even if not seeded into Firestore.

export interface ServerBuiltInProblem {
  id: string
  assessmentId: string
  functionNames: {
    python: string
    javascript: string
    cpp: string
    java: string
  }
  testCases: Array<{
    id: string
    label: string
    args: unknown[]
    expected: unknown
    hidden?: boolean
    compareUnordered?: boolean
  }>
}

export const BUILT_IN_OA_PROBLEMS: Record<string, ServerBuiltInProblem> = {
  "oa-two-sum": {
    "id": "oa-two-sum",
    "assessmentId": "oa-service-01",
    "functionNames": {
      "python": "two_sum",
      "cpp": "twoSum",
      "java": "twoSum",
      "javascript": "twoSum"
    },
    "testCases": [
      {
        "id": "ts-1",
        "label": "Sample 1: [2, 7, 11, 15], target 9",
        "args": [
          [
            2,
            7,
            11,
            15
          ],
          9
        ],
        "expected": [
          0,
          1
        ]
      },
      {
        "id": "ts-2",
        "label": "Sample 2: [3, 2, 4], target 6",
        "args": [
          [
            3,
            2,
            4
          ],
          6
        ],
        "expected": [
          1,
          2
        ]
      },
      {
        "id": "ts-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            3,
            3
          ],
          6
        ],
        "expected": [
          0,
          1
        ],
        "hidden": true
      },
      {
        "id": "ts-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            -5,
            4,
            9,
            -2
          ],
          2
        ],
        "expected": [
          1,
          3
        ],
        "hidden": true
      },
      {
        "id": "ts-5",
        "label": "Hidden Edge 3",
        "args": [
          [
            0,
            4,
            3,
            0
          ],
          0
        ],
        "expected": [
          0,
          3
        ],
        "hidden": true
      }
    ]
  },
  "oa-max-subarray": {
    "id": "oa-max-subarray",
    "assessmentId": "oa-service-02",
    "functionNames": {
      "python": "max_subarray",
      "cpp": "maxSubArray",
      "java": "maxSubArray",
      "javascript": "maxSubArray"
    },
    "testCases": [
      {
        "id": "ms-1",
        "label": "Sample 1: [-2,1,-3,4,-1,2,1,-5,4]",
        "args": [
          [
            -2,
            1,
            -3,
            4,
            -1,
            2,
            1,
            -5,
            4
          ]
        ],
        "expected": 6
      },
      {
        "id": "ms-2",
        "label": "Sample 2: [5, 4, -1, 7, 8]",
        "args": [
          [
            5,
            4,
            -1,
            7,
            8
          ]
        ],
        "expected": 23
      },
      {
        "id": "ms-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            -8,
            -3,
            -6,
            -2,
            -5
          ]
        ],
        "expected": -2,
        "hidden": true
      },
      {
        "id": "ms-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            -7
          ]
        ],
        "expected": -7,
        "hidden": true
      }
    ]
  },
  "oa-valid-palindrome": {
    "id": "oa-valid-palindrome",
    "assessmentId": "oa-service-03",
    "functionNames": {
      "python": "is_palindrome",
      "cpp": "isPalindrome",
      "java": "isPalindrome",
      "javascript": "isPalindrome"
    },
    "testCases": [
      {
        "id": "vp-1",
        "label": "Sample 1: \"A man, a plan, a canal: Panama\"",
        "args": [
          "A man, a plan, a canal: Panama"
        ],
        "expected": true
      },
      {
        "id": "vp-2",
        "label": "Sample 2: \"race a car\"",
        "args": [
          "race a car"
        ],
        "expected": false
      },
      {
        "id": "vp-3",
        "label": "Hidden Edge 1",
        "args": [
          " "
        ],
        "expected": true,
        "hidden": true
      },
      {
        "id": "vp-4",
        "label": "Hidden Edge 2",
        "args": [
          "0P"
        ],
        "expected": false,
        "hidden": true
      }
    ]
  },
  "oa-valid-anagram": {
    "id": "oa-valid-anagram",
    "assessmentId": "oa-service-04",
    "functionNames": {
      "python": "is_anagram",
      "cpp": "isAnagram",
      "java": "isAnagram",
      "javascript": "isAnagram"
    },
    "testCases": [
      {
        "id": "va-1",
        "label": "Sample 1: \"anagram\", \"nagaram\"",
        "args": [
          "anagram",
          "nagaram"
        ],
        "expected": true
      },
      {
        "id": "va-2",
        "label": "Sample 2: \"rat\", \"car\"",
        "args": [
          "rat",
          "car"
        ],
        "expected": false
      },
      {
        "id": "va-3",
        "label": "Hidden Edge 1",
        "args": [
          "a",
          "ab"
        ],
        "expected": false,
        "hidden": true
      },
      {
        "id": "va-4",
        "label": "Hidden Edge 2",
        "args": [
          "listen",
          "silent"
        ],
        "expected": true,
        "hidden": true
      }
    ]
  },
  "oa-move-zeros": {
    "id": "oa-move-zeros",
    "assessmentId": "oa-service-05",
    "functionNames": {
      "python": "move_zeros",
      "cpp": "moveZeros",
      "java": "moveZeros",
      "javascript": "moveZeros"
    },
    "testCases": [
      {
        "id": "mz-1",
        "label": "Sample 1: [0, 1, 0, 3, 12]",
        "args": [
          [
            0,
            1,
            0,
            3,
            12
          ]
        ],
        "expected": [
          1,
          3,
          12,
          0,
          0
        ]
      },
      {
        "id": "mz-2",
        "label": "Sample 2: [0]",
        "args": [
          [
            0
          ]
        ],
        "expected": [
          0
        ]
      },
      {
        "id": "mz-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            0,
            0,
            0,
            1
          ]
        ],
        "expected": [
          1,
          0,
          0,
          0
        ],
        "hidden": true
      },
      {
        "id": "mz-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            -1,
            0,
            5,
            0,
            -3
          ]
        ],
        "expected": [
          -1,
          5,
          -3,
          0,
          0
        ],
        "hidden": true
      }
    ]
  },
  "oa-best-time-stock": {
    "id": "oa-best-time-stock",
    "assessmentId": "oa-service-06",
    "functionNames": {
      "python": "max_profit",
      "cpp": "maxProfit",
      "java": "maxProfit",
      "javascript": "maxProfit"
    },
    "testCases": [
      {
        "id": "bs-1",
        "label": "Sample 1: [7, 1, 5, 3, 6, 4]",
        "args": [
          [
            7,
            1,
            5,
            3,
            6,
            4
          ]
        ],
        "expected": 5
      },
      {
        "id": "bs-2",
        "label": "Sample 2: [7, 6, 4, 3, 1]",
        "args": [
          [
            7,
            6,
            4,
            3,
            1
          ]
        ],
        "expected": 0
      },
      {
        "id": "bs-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            2,
            4,
            1
          ]
        ],
        "expected": 2,
        "hidden": true
      },
      {
        "id": "bs-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            5
          ]
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-contains-duplicate": {
    "id": "oa-contains-duplicate",
    "assessmentId": "oa-service-07",
    "functionNames": {
      "python": "contains_duplicate",
      "cpp": "containsDuplicate",
      "java": "containsDuplicate",
      "javascript": "containsDuplicate"
    },
    "testCases": [
      {
        "id": "cd-1",
        "label": "Sample 1: [1, 2, 3, 1]",
        "args": [
          [
            1,
            2,
            3,
            1
          ]
        ],
        "expected": true
      },
      {
        "id": "cd-2",
        "label": "Sample 2: [1, 2, 3, 4]",
        "args": [
          [
            1,
            2,
            3,
            4
          ]
        ],
        "expected": false
      },
      {
        "id": "cd-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            1
          ]
        ],
        "expected": false,
        "hidden": true
      },
      {
        "id": "cd-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            -3,
            0,
            5,
            -3
          ]
        ],
        "expected": true,
        "hidden": true
      }
    ]
  },
  "oa-majority-element": {
    "id": "oa-majority-element",
    "assessmentId": "oa-service-08",
    "functionNames": {
      "python": "majority_element",
      "cpp": "majorityElement",
      "java": "majorityElement",
      "javascript": "majorityElement"
    },
    "testCases": [
      {
        "id": "me-1",
        "label": "Sample 1: [3, 2, 3]",
        "args": [
          [
            3,
            2,
            3
          ]
        ],
        "expected": 3
      },
      {
        "id": "me-2",
        "label": "Sample 2: [2, 2, 1, 1, 1, 2, 2]",
        "args": [
          [
            2,
            2,
            1,
            1,
            1,
            2,
            2
          ]
        ],
        "expected": 2
      },
      {
        "id": "me-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            9
          ]
        ],
        "expected": 9,
        "hidden": true
      },
      {
        "id": "me-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            -1,
            -1,
            2,
            -1,
            3
          ]
        ],
        "expected": -1,
        "hidden": true
      }
    ]
  },
  "oa-array-leaders": {
    "id": "oa-array-leaders",
    "assessmentId": "oa-service-09",
    "functionNames": {
      "python": "array_leaders",
      "cpp": "arrayLeaders",
      "java": "arrayLeaders",
      "javascript": "arrayLeaders"
    },
    "testCases": [
      {
        "id": "al-1",
        "label": "Sample 1: [16, 17, 4, 3, 5, 2]",
        "args": [
          [
            16,
            17,
            4,
            3,
            5,
            2
          ]
        ],
        "expected": [
          17,
          5,
          2
        ]
      },
      {
        "id": "al-2",
        "label": "Sample 2: [10, 4, 2, 4, 1]",
        "args": [
          [
            10,
            4,
            2,
            4,
            1
          ]
        ],
        "expected": [
          10,
          4,
          4,
          1
        ]
      },
      {
        "id": "al-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            5,
            5,
            5
          ]
        ],
        "expected": [
          5,
          5,
          5
        ],
        "hidden": true
      },
      {
        "id": "al-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            -10,
            -2,
            -5
          ]
        ],
        "expected": [
          -2,
          -5
        ],
        "hidden": true
      }
    ]
  },
  "oa-rotate-array": {
    "id": "oa-rotate-array",
    "assessmentId": "oa-service-10",
    "functionNames": {
      "python": "rotate_array",
      "cpp": "rotateArray",
      "java": "rotateArray",
      "javascript": "rotateArray"
    },
    "testCases": [
      {
        "id": "ra-1",
        "label": "Sample 1: [1,2,3,4,5,6,7], k=3",
        "args": [
          [
            1,
            2,
            3,
            4,
            5,
            6,
            7
          ],
          3
        ],
        "expected": [
          5,
          6,
          7,
          1,
          2,
          3,
          4
        ]
      },
      {
        "id": "ra-2",
        "label": "Sample 2: [-1,-100,3,99], k=2",
        "args": [
          [
            -1,
            -100,
            3,
            99
          ],
          2
        ],
        "expected": [
          3,
          99,
          -1,
          -100
        ]
      },
      {
        "id": "ra-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            1,
            2
          ],
          5
        ],
        "expected": [
          2,
          1
        ],
        "hidden": true
      },
      {
        "id": "ra-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            42
          ],
          0
        ],
        "expected": [
          42
        ],
        "hidden": true
      }
    ]
  },
  "oa-missing-number": {
    "id": "oa-missing-number",
    "assessmentId": "oa-service-11",
    "functionNames": {
      "python": "missing_number",
      "cpp": "missingNumber",
      "java": "missingNumber",
      "javascript": "missingNumber"
    },
    "testCases": [
      {
        "id": "mn-1",
        "label": "Sample 1: [3, 0, 1]",
        "args": [
          [
            3,
            0,
            1
          ]
        ],
        "expected": 2
      },
      {
        "id": "mn-2",
        "label": "Sample 2: [0, 1]",
        "args": [
          [
            0,
            1
          ]
        ],
        "expected": 2
      },
      {
        "id": "mn-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            9,
            6,
            4,
            2,
            3,
            5,
            7,
            0,
            1
          ]
        ],
        "expected": 8,
        "hidden": true
      },
      {
        "id": "mn-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            1
          ]
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-single-number": {
    "id": "oa-single-number",
    "assessmentId": "oa-service-12",
    "functionNames": {
      "python": "single_number",
      "cpp": "singleNumber",
      "java": "singleNumber",
      "javascript": "singleNumber"
    },
    "testCases": [
      {
        "id": "sn-1",
        "label": "Sample 1: [2, 2, 1]",
        "args": [
          [
            2,
            2,
            1
          ]
        ],
        "expected": 1
      },
      {
        "id": "sn-2",
        "label": "Sample 2: [4, 1, 2, 1, 2]",
        "args": [
          [
            4,
            1,
            2,
            1,
            2
          ]
        ],
        "expected": 4
      },
      {
        "id": "sn-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            7
          ]
        ],
        "expected": 7,
        "hidden": true
      },
      {
        "id": "sn-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            -3,
            9,
            -3,
            5,
            9
          ]
        ],
        "expected": 5,
        "hidden": true
      }
    ]
  },
  "oa-first-unique-char": {
    "id": "oa-first-unique-char",
    "assessmentId": "oa-service-13",
    "functionNames": {
      "python": "first_unique_char",
      "cpp": "firstUniqueChar",
      "java": "firstUniqueChar",
      "javascript": "firstUniqueChar"
    },
    "testCases": [
      {
        "id": "fu-1",
        "label": "Sample 1: \"leetcode\"",
        "args": [
          "leetcode"
        ],
        "expected": 0
      },
      {
        "id": "fu-2",
        "label": "Sample 2: \"loveleetcode\"",
        "args": [
          "loveleetcode"
        ],
        "expected": 2
      },
      {
        "id": "fu-3",
        "label": "Hidden Edge 1",
        "args": [
          "aabb"
        ],
        "expected": -1,
        "hidden": true
      },
      {
        "id": "fu-4",
        "label": "Hidden Edge 2",
        "args": [
          "z"
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-longest-common-prefix": {
    "id": "oa-longest-common-prefix",
    "assessmentId": "oa-service-14",
    "functionNames": {
      "python": "longest_common_prefix",
      "cpp": "longestCommonPrefix",
      "java": "longestCommonPrefix",
      "javascript": "longestCommonPrefix"
    },
    "testCases": [
      {
        "id": "lcp-1",
        "label": "Sample 1: [\"flower\",\"flow\",\"flight\"]",
        "args": [
          [
            "flower",
            "flow",
            "flight"
          ]
        ],
        "expected": "fl"
      },
      {
        "id": "lcp-2",
        "label": "Sample 2: [\"dog\",\"racecar\",\"car\"]",
        "args": [
          [
            "dog",
            "racecar",
            "car"
          ]
        ],
        "expected": ""
      },
      {
        "id": "lcp-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            "single"
          ]
        ],
        "expected": "single",
        "hidden": true
      },
      {
        "id": "lcp-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            "ab",
            "a"
          ]
        ],
        "expected": "a",
        "hidden": true
      }
    ]
  },
  "oa-string-compression": {
    "id": "oa-string-compression",
    "assessmentId": "oa-service-15",
    "functionNames": {
      "python": "compress_string",
      "cpp": "compressString",
      "java": "compressString",
      "javascript": "compressString"
    },
    "testCases": [
      {
        "id": "sc-1",
        "label": "Sample 1: \"aaabbc\"",
        "args": [
          "aaabbc"
        ],
        "expected": "a3b2c"
      },
      {
        "id": "sc-2",
        "label": "Sample 2: \"abcd\"",
        "args": [
          "abcd"
        ],
        "expected": "abcd"
      },
      {
        "id": "sc-3",
        "label": "Hidden Edge 1",
        "args": [
          ""
        ],
        "expected": "",
        "hidden": true
      },
      {
        "id": "sc-4",
        "label": "Hidden Edge 2",
        "args": [
          "aaaaaaaaaaaa"
        ],
        "expected": "a12",
        "hidden": true
      }
    ]
  },
  "oa-valid-parentheses": {
    "id": "oa-valid-parentheses",
    "assessmentId": "oa-service-16",
    "functionNames": {
      "python": "is_valid_brackets",
      "cpp": "isValidBrackets",
      "java": "isValidBrackets",
      "javascript": "isValidBrackets"
    },
    "testCases": [
      {
        "id": "vb-1",
        "label": "Sample 1: \"()[]{}\"",
        "args": [
          "()[]{}"
        ],
        "expected": true
      },
      {
        "id": "vb-2",
        "label": "Sample 2: \"(]\"",
        "args": [
          "(]"
        ],
        "expected": false
      },
      {
        "id": "vb-3",
        "label": "Hidden Edge 1",
        "args": [
          "([{}])"
        ],
        "expected": true,
        "hidden": true
      },
      {
        "id": "vb-4",
        "label": "Hidden Edge 2",
        "args": [
          "((("
        ],
        "expected": false,
        "hidden": true
      }
    ]
  },
  "oa-roman-to-int": {
    "id": "oa-roman-to-int",
    "assessmentId": "oa-service-17",
    "functionNames": {
      "python": "roman_to_int",
      "cpp": "romanToInt",
      "java": "romanToInt",
      "javascript": "romanToInt"
    },
    "testCases": [
      {
        "id": "ri-1",
        "label": "Sample 1: \"LVIII\"",
        "args": [
          "LVIII"
        ],
        "expected": 58
      },
      {
        "id": "ri-2",
        "label": "Sample 2: \"MCMXCIV\"",
        "args": [
          "MCMXCIV"
        ],
        "expected": 1994
      },
      {
        "id": "ri-3",
        "label": "Hidden Edge 1",
        "args": [
          "IV"
        ],
        "expected": 4,
        "hidden": true
      },
      {
        "id": "ri-4",
        "label": "Hidden Edge 2",
        "args": [
          "MMMCMXCIX"
        ],
        "expected": 3999,
        "hidden": true
      }
    ]
  },
  "oa-count-primes": {
    "id": "oa-count-primes",
    "assessmentId": "oa-service-18",
    "functionNames": {
      "python": "count_primes",
      "cpp": "countPrimes",
      "java": "countPrimes",
      "javascript": "countPrimes"
    },
    "testCases": [
      {
        "id": "cp-1",
        "label": "Sample 1: n = 10",
        "args": [
          10
        ],
        "expected": 4
      },
      {
        "id": "cp-2",
        "label": "Sample 2: n = 0",
        "args": [
          0
        ],
        "expected": 0
      },
      {
        "id": "cp-3",
        "label": "Hidden Edge 1",
        "args": [
          2
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "cp-4",
        "label": "Hidden Edge 2",
        "args": [
          100
        ],
        "expected": 25,
        "hidden": true
      }
    ]
  },
  "oa-spiral-matrix": {
    "id": "oa-spiral-matrix",
    "assessmentId": "oa-service-19",
    "functionNames": {
      "python": "spiral_order",
      "cpp": "spiralOrder",
      "java": "spiralOrder",
      "javascript": "spiralOrder"
    },
    "testCases": [
      {
        "id": "sm-1",
        "label": "Sample 1: 3x3 matrix",
        "args": [
          [
            [
              1,
              2,
              3
            ],
            [
              4,
              5,
              6
            ],
            [
              7,
              8,
              9
            ]
          ]
        ],
        "expected": [
          1,
          2,
          3,
          6,
          9,
          8,
          7,
          4,
          5
        ]
      },
      {
        "id": "sm-2",
        "label": "Sample 2: 3x4 matrix",
        "args": [
          [
            [
              1,
              2,
              3,
              4
            ],
            [
              5,
              6,
              7,
              8
            ],
            [
              9,
              10,
              11,
              12
            ]
          ]
        ],
        "expected": [
          1,
          2,
          3,
          4,
          8,
          12,
          11,
          10,
          9,
          5,
          6,
          7
        ]
      },
      {
        "id": "sm-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            [
              1,
              2,
              3
            ]
          ]
        ],
        "expected": [
          1,
          2,
          3
        ],
        "hidden": true
      },
      {
        "id": "sm-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            [
              1
            ],
            [
              2
            ],
            [
              3
            ]
          ]
        ],
        "expected": [
          1,
          2,
          3
        ],
        "hidden": true
      }
    ]
  },
  "oa-rotate-matrix-sum": {
    "id": "oa-rotate-matrix-sum",
    "assessmentId": "oa-service-20",
    "functionNames": {
      "python": "diagonal_sum",
      "cpp": "diagonalSum",
      "java": "diagonalSum",
      "javascript": "diagonalSum"
    },
    "testCases": [
      {
        "id": "ds-1",
        "label": "Sample 1: 3x3 matrix",
        "args": [
          [
            [
              1,
              2,
              3
            ],
            [
              4,
              5,
              6
            ],
            [
              7,
              8,
              9
            ]
          ]
        ],
        "expected": 25
      },
      {
        "id": "ds-2",
        "label": "Sample 2: 2x2 matrix",
        "args": [
          [
            [
              1,
              2
            ],
            [
              3,
              4
            ]
          ]
        ],
        "expected": 10
      },
      {
        "id": "ds-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            [
              5
            ]
          ]
        ],
        "expected": 5,
        "hidden": true
      },
      {
        "id": "ds-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            [
              1,
              1,
              1,
              1
            ],
            [
              1,
              1,
              1,
              1
            ],
            [
              1,
              1,
              1,
              1
            ],
            [
              1,
              1,
              1,
              1
            ]
          ]
        ],
        "expected": 8,
        "hidden": true
      }
    ]
  },
  "oa-subarray-sum-k": {
    "id": "oa-subarray-sum-k",
    "assessmentId": "oa-product-01",
    "functionNames": {
      "python": "subarray_sum",
      "cpp": "subarraySum",
      "java": "subarraySum",
      "javascript": "subarraySum"
    },
    "testCases": [
      {
        "id": "sk-1",
        "label": "Sample 1: [1, 1, 1], k = 2",
        "args": [
          [
            1,
            1,
            1
          ],
          2
        ],
        "expected": 2
      },
      {
        "id": "sk-2",
        "label": "Sample 2: [1, 2, 3], k = 3",
        "args": [
          [
            1,
            2,
            3
          ],
          3
        ],
        "expected": 2
      },
      {
        "id": "sk-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            3,
            -1,
            2,
            -2,
            4
          ],
          2
        ],
        "expected": 4,
        "hidden": true
      },
      {
        "id": "sk-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            0,
            0,
            0
          ],
          0
        ],
        "expected": 6,
        "hidden": true
      }
    ]
  },
  "oa-longest-unique-substr": {
    "id": "oa-longest-unique-substr",
    "assessmentId": "oa-product-02",
    "functionNames": {
      "python": "longest_unique",
      "cpp": "longestUnique",
      "java": "longestUnique",
      "javascript": "longestUnique"
    },
    "testCases": [
      {
        "id": "lu-1",
        "label": "Sample 1: \"abcabcbb\"",
        "args": [
          "abcabcbb"
        ],
        "expected": 3
      },
      {
        "id": "lu-2",
        "label": "Sample 2: \"pwwkew\"",
        "args": [
          "pwwkew"
        ],
        "expected": 3
      },
      {
        "id": "lu-3",
        "label": "Hidden Edge 1",
        "args": [
          ""
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "lu-4",
        "label": "Hidden Edge 2",
        "args": [
          "bbbbbb"
        ],
        "expected": 1,
        "hidden": true
      },
      {
        "id": "lu-5",
        "label": "Hidden Edge 3",
        "args": [
          "abba"
        ],
        "expected": 2,
        "hidden": true
      }
    ]
  },
  "oa-binary-search": {
    "id": "oa-binary-search",
    "assessmentId": "oa-product-03",
    "functionNames": {
      "python": "binary_search",
      "cpp": "binarySearch",
      "java": "binarySearch",
      "javascript": "binarySearch"
    },
    "testCases": [
      {
        "id": "bsearch-1",
        "label": "Sample 1: [-1,0,3,5,9,12], target 9",
        "args": [
          [
            -1,
            0,
            3,
            5,
            9,
            12
          ],
          9
        ],
        "expected": 4
      },
      {
        "id": "bsearch-2",
        "label": "Sample 2: [-1,0,3,5,9,12], target 2",
        "args": [
          [
            -1,
            0,
            3,
            5,
            9,
            12
          ],
          2
        ],
        "expected": -1
      },
      {
        "id": "bsearch-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            5
          ],
          5
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "bsearch-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            5
          ],
          -5
        ],
        "expected": -1,
        "hidden": true
      }
    ]
  },
  "oa-search-rotated": {
    "id": "oa-search-rotated",
    "assessmentId": "oa-product-04",
    "functionNames": {
      "python": "search_rotated",
      "cpp": "searchRotated",
      "java": "searchRotated",
      "javascript": "searchRotated"
    },
    "testCases": [
      {
        "id": "sr-1",
        "label": "Sample 1: [4,5,6,7,0,1,2], target 0",
        "args": [
          [
            4,
            5,
            6,
            7,
            0,
            1,
            2
          ],
          0
        ],
        "expected": 4
      },
      {
        "id": "sr-2",
        "label": "Sample 2: [4,5,6,7,0,1,2], target 3",
        "args": [
          [
            4,
            5,
            6,
            7,
            0,
            1,
            2
          ],
          3
        ],
        "expected": -1
      },
      {
        "id": "sr-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            3,
            1
          ],
          1
        ],
        "expected": 1,
        "hidden": true
      },
      {
        "id": "sr-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            1
          ],
          0
        ],
        "expected": -1,
        "hidden": true
      }
    ]
  },
  "oa-koko-bananas": {
    "id": "oa-koko-bananas",
    "assessmentId": "oa-product-05",
    "functionNames": {
      "python": "min_eating_speed",
      "cpp": "minEatingSpeed",
      "java": "minEatingSpeed",
      "javascript": "minEatingSpeed"
    },
    "testCases": [
      {
        "id": "kb-1",
        "label": "Sample 1: [3,6,7,11], h=8",
        "args": [
          [
            3,
            6,
            7,
            11
          ],
          8
        ],
        "expected": 4
      },
      {
        "id": "kb-2",
        "label": "Sample 2: [30,11,23,4,20], h=5",
        "args": [
          [
            30,
            11,
            23,
            4,
            20
          ],
          5
        ],
        "expected": 30
      },
      {
        "id": "kb-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            30,
            11,
            23,
            4,
            20
          ],
          6
        ],
        "expected": 23,
        "hidden": true
      },
      {
        "id": "kb-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            5
          ],
          5
        ],
        "expected": 1,
        "hidden": true
      }
    ]
  },
  "oa-find-peak": {
    "id": "oa-find-peak",
    "assessmentId": "oa-product-06",
    "functionNames": {
      "python": "find_peak_element",
      "cpp": "findPeakElement",
      "java": "findPeakElement",
      "javascript": "findPeakElement"
    },
    "testCases": [
      {
        "id": "fp-1",
        "label": "Sample 1: [1, 2, 3, 1]",
        "args": [
          [
            1,
            2,
            3,
            1
          ]
        ],
        "expected": 2
      },
      {
        "id": "fp-2",
        "label": "Sample 2: [1, 2, 3, 4, 5]",
        "args": [
          [
            1,
            2,
            3,
            4,
            5
          ]
        ],
        "expected": 4
      },
      {
        "id": "fp-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            5,
            4,
            3,
            2
          ]
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "fp-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            42
          ]
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-two-sum-sorted": {
    "id": "oa-two-sum-sorted",
    "assessmentId": "oa-product-07",
    "functionNames": {
      "python": "two_sum_sorted",
      "cpp": "twoSumSorted",
      "java": "twoSumSorted",
      "javascript": "twoSumSorted"
    },
    "testCases": [
      {
        "id": "tss-1",
        "label": "Sample 1: [2,7,11,15], target 9",
        "args": [
          [
            2,
            7,
            11,
            15
          ],
          9
        ],
        "expected": [
          1,
          2
        ]
      },
      {
        "id": "tss-2",
        "label": "Sample 2: [2,3,4], target 6",
        "args": [
          [
            2,
            3,
            4
          ],
          6
        ],
        "expected": [
          1,
          3
        ]
      },
      {
        "id": "tss-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            -1,
            0
          ],
          -1
        ],
        "expected": [
          1,
          2
        ],
        "hidden": true
      },
      {
        "id": "tss-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            1,
            3,
            5,
            7,
            9
          ],
          12
        ],
        "expected": [
          2,
          5
        ],
        "hidden": true
      }
    ]
  },
  "oa-three-sum": {
    "id": "oa-three-sum",
    "assessmentId": "oa-product-08",
    "functionNames": {
      "python": "three_sum",
      "cpp": "threeSum",
      "java": "threeSum",
      "javascript": "threeSum"
    },
    "testCases": [
      {
        "id": "3s-1",
        "label": "Sample 1: [-1,0,1,2,-1,-4]",
        "args": [
          [
            -1,
            0,
            1,
            2,
            -1,
            -4
          ]
        ],
        "expected": [
          [
            -1,
            -1,
            2
          ],
          [
            -1,
            0,
            1
          ]
        ],
        "compareUnordered": true
      },
      {
        "id": "3s-2",
        "label": "Sample 2: [0,1,1]",
        "args": [
          [
            0,
            1,
            1
          ]
        ],
        "expected": [],
        "compareUnordered": true
      },
      {
        "id": "3s-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            0,
            0,
            0,
            0
          ]
        ],
        "expected": [
          [
            0,
            0,
            0
          ]
        ],
        "hidden": true,
        "compareUnordered": true
      },
      {
        "id": "3s-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            -2,
            0,
            1,
            1,
            2
          ]
        ],
        "expected": [
          [
            -2,
            0,
            2
          ],
          [
            -2,
            1,
            1
          ]
        ],
        "hidden": true,
        "compareUnordered": true
      }
    ]
  },
  "oa-container-water": {
    "id": "oa-container-water",
    "assessmentId": "oa-product-09",
    "functionNames": {
      "python": "max_area",
      "cpp": "maxArea",
      "java": "maxArea",
      "javascript": "maxArea"
    },
    "testCases": [
      {
        "id": "cw-1",
        "label": "Sample 1: [1,8,6,2,5,4,8,3,7]",
        "args": [
          [
            1,
            8,
            6,
            2,
            5,
            4,
            8,
            3,
            7
          ]
        ],
        "expected": 49
      },
      {
        "id": "cw-2",
        "label": "Sample 2: [1,1]",
        "args": [
          [
            1,
            1
          ]
        ],
        "expected": 1
      },
      {
        "id": "cw-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            4,
            3,
            2,
            1,
            4
          ]
        ],
        "expected": 16,
        "hidden": true
      },
      {
        "id": "cw-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            0,
            2
          ]
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-trapping-rain": {
    "id": "oa-trapping-rain",
    "assessmentId": "oa-product-10",
    "functionNames": {
      "python": "trap_water",
      "cpp": "trapWater",
      "java": "trapWater",
      "javascript": "trapWater"
    },
    "testCases": [
      {
        "id": "tr-1",
        "label": "Sample 1: [0,1,0,2,1,0,1,3,2,1,2,1]",
        "args": [
          [
            0,
            1,
            0,
            2,
            1,
            0,
            1,
            3,
            2,
            1,
            2,
            1
          ]
        ],
        "expected": 6
      },
      {
        "id": "tr-2",
        "label": "Sample 2: [4,2,0,3,2,5]",
        "args": [
          [
            4,
            2,
            0,
            3,
            2,
            5
          ]
        ],
        "expected": 9
      },
      {
        "id": "tr-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            1,
            2,
            3
          ]
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "tr-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            5,
            0,
            5
          ]
        ],
        "expected": 5,
        "hidden": true
      }
    ]
  },
  "oa-product-except-self": {
    "id": "oa-product-except-self",
    "assessmentId": "oa-product-11",
    "functionNames": {
      "python": "product_except_self",
      "cpp": "productExceptSelf",
      "java": "productExceptSelf",
      "javascript": "productExceptSelf"
    },
    "testCases": [
      {
        "id": "pes-1",
        "label": "Sample 1: [1,2,3,4]",
        "args": [
          [
            1,
            2,
            3,
            4
          ]
        ],
        "expected": [
          24,
          12,
          8,
          6
        ]
      },
      {
        "id": "pes-2",
        "label": "Sample 2: [-1,1,0,-3,3]",
        "args": [
          [
            -1,
            1,
            0,
            -3,
            3
          ]
        ],
        "expected": [
          0,
          0,
          9,
          0,
          0
        ]
      },
      {
        "id": "pes-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            0,
            0,
            2
          ]
        ],
        "expected": [
          0,
          0,
          0
        ],
        "hidden": true
      },
      {
        "id": "pes-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            2,
            3
          ]
        ],
        "expected": [
          3,
          2
        ],
        "hidden": true
      }
    ]
  },
  "oa-group-anagrams": {
    "id": "oa-group-anagrams",
    "assessmentId": "oa-product-12",
    "functionNames": {
      "python": "group_anagrams",
      "cpp": "groupAnagrams",
      "java": "groupAnagrams",
      "javascript": "groupAnagrams"
    },
    "testCases": [
      {
        "id": "ga-1",
        "label": "Sample 1: [\"eat\",\"tea\",\"tan\",\"ate\",\"nat\",\"bat\"]",
        "args": [
          [
            "eat",
            "tea",
            "tan",
            "ate",
            "nat",
            "bat"
          ]
        ],
        "expected": [
          [
            "ate",
            "eat",
            "tea"
          ],
          [
            "bat"
          ],
          [
            "nat",
            "tan"
          ]
        ],
        "compareUnordered": true
      },
      {
        "id": "ga-2",
        "label": "Sample 2: [\"\"]",
        "args": [
          [
            ""
          ]
        ],
        "expected": [
          [
            ""
          ]
        ],
        "compareUnordered": true
      },
      {
        "id": "ga-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            "a"
          ]
        ],
        "expected": [
          [
            "a"
          ]
        ],
        "hidden": true,
        "compareUnordered": true
      },
      {
        "id": "ga-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            "ab",
            "ba",
            "cd",
            "dc"
          ]
        ],
        "expected": [
          [
            "ab",
            "ba"
          ],
          [
            "cd",
            "dc"
          ]
        ],
        "hidden": true,
        "compareUnordered": true
      }
    ]
  },
  "oa-longest-consec": {
    "id": "oa-longest-consec",
    "assessmentId": "oa-product-13",
    "functionNames": {
      "python": "longest_consecutive",
      "cpp": "longestConsecutive",
      "java": "longestConsecutive",
      "javascript": "longestConsecutive"
    },
    "testCases": [
      {
        "id": "lc-1",
        "label": "Sample 1: [100,4,200,1,3,2]",
        "args": [
          [
            100,
            4,
            200,
            1,
            3,
            2
          ]
        ],
        "expected": 4
      },
      {
        "id": "lc-2",
        "label": "Sample 2: [0,3,7,2,5,8,4,6,0,1]",
        "args": [
          [
            0,
            3,
            7,
            2,
            5,
            8,
            4,
            6,
            0,
            1
          ]
        ],
        "expected": 9
      },
      {
        "id": "lc-3",
        "label": "Hidden Edge 1",
        "args": [
          []
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "lc-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            1,
            2,
            0,
            1
          ]
        ],
        "expected": 3,
        "hidden": true
      }
    ]
  },
  "oa-merge-intervals": {
    "id": "oa-merge-intervals",
    "assessmentId": "oa-product-14",
    "functionNames": {
      "python": "merge_intervals",
      "cpp": "mergeIntervals",
      "java": "mergeIntervals",
      "javascript": "mergeIntervals"
    },
    "testCases": [
      {
        "id": "mi-1",
        "label": "Sample 1: [[1,3],[2,6],[8,10],[15,18]]",
        "args": [
          [
            [
              1,
              3
            ],
            [
              2,
              6
            ],
            [
              8,
              10
            ],
            [
              15,
              18
            ]
          ]
        ],
        "expected": [
          [
            1,
            6
          ],
          [
            8,
            10
          ],
          [
            15,
            18
          ]
        ]
      },
      {
        "id": "mi-2",
        "label": "Sample 2: [[1,4],[4,5]]",
        "args": [
          [
            [
              1,
              4
            ],
            [
              4,
              5
            ]
          ]
        ],
        "expected": [
          [
            1,
            5
          ]
        ]
      },
      {
        "id": "mi-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            [
              1,
              4
            ],
            [
              0,
              4
            ]
          ]
        ],
        "expected": [
          [
            0,
            4
          ]
        ],
        "hidden": true
      },
      {
        "id": "mi-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            [
              1,
              4
            ],
            [
              2,
              3
            ]
          ]
        ],
        "expected": [
          [
            1,
            4
          ]
        ],
        "hidden": true
      }
    ]
  },
  "oa-insert-interval": {
    "id": "oa-insert-interval",
    "assessmentId": "oa-product-15",
    "functionNames": {
      "python": "insert_interval",
      "cpp": "insertInterval",
      "java": "insertInterval",
      "javascript": "insertInterval"
    },
    "testCases": [
      {
        "id": "ii-1",
        "label": "Sample 1: [[1,3],[6,9]], new [2,5]",
        "args": [
          [
            [
              1,
              3
            ],
            [
              6,
              9
            ]
          ],
          [
            2,
            5
          ]
        ],
        "expected": [
          [
            1,
            5
          ],
          [
            6,
            9
          ]
        ]
      },
      {
        "id": "ii-2",
        "label": "Sample 2: [[1,2],[3,5],[6,7],[8,10],[12,16]], new [4,8]",
        "args": [
          [
            [
              1,
              2
            ],
            [
              3,
              5
            ],
            [
              6,
              7
            ],
            [
              8,
              10
            ],
            [
              12,
              16
            ]
          ],
          [
            4,
            8
          ]
        ],
        "expected": [
          [
            1,
            2
          ],
          [
            3,
            10
          ],
          [
            12,
            16
          ]
        ]
      },
      {
        "id": "ii-3",
        "label": "Hidden Edge 1",
        "args": [
          [],
          [
            5,
            7
          ]
        ],
        "expected": [
          [
            5,
            7
          ]
        ],
        "hidden": true
      },
      {
        "id": "ii-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            [
              1,
              5
            ]
          ],
          [
            2,
            3
          ]
        ],
        "expected": [
          [
            1,
            5
          ]
        ],
        "hidden": true
      }
    ]
  },
  "oa-meeting-rooms-min": {
    "id": "oa-meeting-rooms-min",
    "assessmentId": "oa-product-16",
    "functionNames": {
      "python": "min_meeting_rooms",
      "cpp": "minMeetingRooms",
      "java": "minMeetingRooms",
      "javascript": "minMeetingRooms"
    },
    "testCases": [
      {
        "id": "mr-1",
        "label": "Sample 1: [[0,30],[5,10],[15,20]]",
        "args": [
          [
            [
              0,
              30
            ],
            [
              5,
              10
            ],
            [
              15,
              20
            ]
          ]
        ],
        "expected": 2
      },
      {
        "id": "mr-2",
        "label": "Sample 2: [[7,10],[2,4]]",
        "args": [
          [
            [
              7,
              10
            ],
            [
              2,
              4
            ]
          ]
        ],
        "expected": 1
      },
      {
        "id": "mr-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            [
              1,
              5
            ],
            [
              5,
              10
            ]
          ]
        ],
        "expected": 1,
        "hidden": true
      },
      {
        "id": "mr-4",
        "label": "Hidden Edge 2",
        "args": [
          []
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-daily-temperatures": {
    "id": "oa-daily-temperatures",
    "assessmentId": "oa-product-17",
    "functionNames": {
      "python": "daily_temperatures",
      "cpp": "dailyTemperatures",
      "java": "dailyTemperatures",
      "javascript": "dailyTemperatures"
    },
    "testCases": [
      {
        "id": "dt-1",
        "label": "Sample 1: [73,74,75,71,69,72,76,73]",
        "args": [
          [
            73,
            74,
            75,
            71,
            69,
            72,
            76,
            73
          ]
        ],
        "expected": [
          1,
          1,
          4,
          2,
          1,
          1,
          0,
          0
        ]
      },
      {
        "id": "dt-2",
        "label": "Sample 2: [30,40,50,60]",
        "args": [
          [
            30,
            40,
            50,
            60
          ]
        ],
        "expected": [
          1,
          1,
          1,
          0
        ]
      },
      {
        "id": "dt-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            60,
            50,
            40
          ]
        ],
        "expected": [
          0,
          0,
          0
        ],
        "hidden": true
      },
      {
        "id": "dt-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            50,
            50,
            51
          ]
        ],
        "expected": [
          2,
          1,
          0
        ],
        "hidden": true
      }
    ]
  },
  "oa-next-greater": {
    "id": "oa-next-greater",
    "assessmentId": "oa-product-18",
    "functionNames": {
      "python": "next_greater",
      "cpp": "nextGreater",
      "java": "nextGreater",
      "javascript": "nextGreater"
    },
    "testCases": [
      {
        "id": "ng-1",
        "label": "Sample 1: [4, 5, 2, 25]",
        "args": [
          [
            4,
            5,
            2,
            25
          ]
        ],
        "expected": [
          5,
          25,
          25,
          -1
        ]
      },
      {
        "id": "ng-2",
        "label": "Sample 2: [13, 7, 6, 12]",
        "args": [
          [
            13,
            7,
            6,
            12
          ]
        ],
        "expected": [
          -1,
          12,
          12,
          -1
        ]
      },
      {
        "id": "ng-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            1,
            1,
            1
          ]
        ],
        "expected": [
          -1,
          -1,
          -1
        ],
        "hidden": true
      },
      {
        "id": "ng-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            2,
            1,
            2,
            4,
            3
          ]
        ],
        "expected": [
          4,
          2,
          4,
          -1,
          -1
        ],
        "hidden": true
      }
    ]
  },
  "oa-min-window-sub": {
    "id": "oa-min-window-sub",
    "assessmentId": "oa-product-19",
    "functionNames": {
      "python": "min_window",
      "cpp": "minWindow",
      "java": "minWindow",
      "javascript": "minWindow"
    },
    "testCases": [
      {
        "id": "mw-1",
        "label": "Sample 1: \"ADOBECODEBANC\", \"ABC\"",
        "args": [
          "ADOBECODEBANC",
          "ABC"
        ],
        "expected": "BANC"
      },
      {
        "id": "mw-2",
        "label": "Sample 2: \"a\", \"aa\"",
        "args": [
          "a",
          "aa"
        ],
        "expected": ""
      },
      {
        "id": "mw-3",
        "label": "Hidden Edge 1",
        "args": [
          "aa",
          "aa"
        ],
        "expected": "aa",
        "hidden": true
      },
      {
        "id": "mw-4",
        "label": "Hidden Edge 2",
        "args": [
          "ab",
          "b"
        ],
        "expected": "b",
        "hidden": true
      }
    ]
  },
  "oa-sliding-max-k": {
    "id": "oa-sliding-max-k",
    "assessmentId": "oa-product-20",
    "functionNames": {
      "python": "max_sum_k",
      "cpp": "maxSumK",
      "java": "maxSumK",
      "javascript": "maxSumK"
    },
    "testCases": [
      {
        "id": "smk-1",
        "label": "Sample 1: [2,1,5,1,3,2], k=3",
        "args": [
          [
            2,
            1,
            5,
            1,
            3,
            2
          ],
          3
        ],
        "expected": 9
      },
      {
        "id": "smk-2",
        "label": "Sample 2: [2,3,4,1,5], k=2",
        "args": [
          [
            2,
            3,
            4,
            1,
            5
          ],
          2
        ],
        "expected": 7
      },
      {
        "id": "smk-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            -4,
            -2,
            -7,
            -1
          ],
          2
        ],
        "expected": -6,
        "hidden": true
      },
      {
        "id": "smk-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            10
          ],
          1
        ],
        "expected": 10,
        "hidden": true
      }
    ]
  },
  "oa-gas-station": {
    "id": "oa-gas-station",
    "assessmentId": "oa-product-21",
    "functionNames": {
      "python": "can_complete_circuit",
      "cpp": "canCompleteCircuit",
      "java": "canCompleteCircuit",
      "javascript": "canCompleteCircuit"
    },
    "testCases": [
      {
        "id": "gs-1",
        "label": "Sample 1: gas [1,2,3,4,5], cost [3,4,5,1,2]",
        "args": [
          [
            1,
            2,
            3,
            4,
            5
          ],
          [
            3,
            4,
            5,
            1,
            2
          ]
        ],
        "expected": 3
      },
      {
        "id": "gs-2",
        "label": "Sample 2: gas [2,3,4], cost [3,4,3]",
        "args": [
          [
            2,
            3,
            4
          ],
          [
            3,
            4,
            3
          ]
        ],
        "expected": -1
      },
      {
        "id": "gs-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            5
          ],
          [
            4
          ]
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "gs-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            3,
            1,
            1
          ],
          [
            1,
            2,
            2
          ]
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-jump-game": {
    "id": "oa-jump-game",
    "assessmentId": "oa-product-22",
    "functionNames": {
      "python": "can_jump",
      "cpp": "canJump",
      "java": "canJump",
      "javascript": "canJump"
    },
    "testCases": [
      {
        "id": "jg-1",
        "label": "Sample 1: [2,3,1,1,4]",
        "args": [
          [
            2,
            3,
            1,
            1,
            4
          ]
        ],
        "expected": true
      },
      {
        "id": "jg-2",
        "label": "Sample 2: [3,2,1,0,4]",
        "args": [
          [
            3,
            2,
            1,
            0,
            4
          ]
        ],
        "expected": false
      },
      {
        "id": "jg-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            0
          ]
        ],
        "expected": true,
        "hidden": true
      },
      {
        "id": "jg-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            2,
            0,
            0
          ]
        ],
        "expected": true,
        "hidden": true
      }
    ]
  },
  "oa-jump-game-ii": {
    "id": "oa-jump-game-ii",
    "assessmentId": "oa-product-23",
    "functionNames": {
      "python": "min_jumps",
      "cpp": "minJumps",
      "java": "minJumps",
      "javascript": "minJumps"
    },
    "testCases": [
      {
        "id": "jg2-1",
        "label": "Sample 1: [2,3,1,1,4]",
        "args": [
          [
            2,
            3,
            1,
            1,
            4
          ]
        ],
        "expected": 2
      },
      {
        "id": "jg2-2",
        "label": "Sample 2: [2,3,0,1,4]",
        "args": [
          [
            2,
            3,
            0,
            1,
            4
          ]
        ],
        "expected": 2
      },
      {
        "id": "jg2-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            0
          ]
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "jg2-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            1,
            2,
            1,
            1,
            1
          ]
        ],
        "expected": 3,
        "hidden": true
      }
    ]
  },
  "oa-sort-colors": {
    "id": "oa-sort-colors",
    "assessmentId": "oa-product-24",
    "functionNames": {
      "python": "sort_colors",
      "cpp": "sortColors",
      "java": "sortColors",
      "javascript": "sortColors"
    },
    "testCases": [
      {
        "id": "scl-1",
        "label": "Sample 1: [2,0,2,1,1,0]",
        "args": [
          [
            2,
            0,
            2,
            1,
            1,
            0
          ]
        ],
        "expected": [
          0,
          0,
          1,
          1,
          2,
          2
        ]
      },
      {
        "id": "scl-2",
        "label": "Sample 2: [2,0,1]",
        "args": [
          [
            2,
            0,
            1
          ]
        ],
        "expected": [
          0,
          1,
          2
        ]
      },
      {
        "id": "scl-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            1,
            1,
            1
          ]
        ],
        "expected": [
          1,
          1,
          1
        ],
        "hidden": true
      },
      {
        "id": "scl-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            2,
            2,
            0,
            0
          ]
        ],
        "expected": [
          0,
          0,
          2,
          2
        ],
        "hidden": true
      }
    ]
  },
  "oa-stock-ii": {
    "id": "oa-stock-ii",
    "assessmentId": "oa-product-25",
    "functionNames": {
      "python": "max_profit_multi",
      "cpp": "maxProfitMulti",
      "java": "maxProfitMulti",
      "javascript": "maxProfitMulti"
    },
    "testCases": [
      {
        "id": "bs2-1",
        "label": "Sample 1: [7,1,5,3,6,4]",
        "args": [
          [
            7,
            1,
            5,
            3,
            6,
            4
          ]
        ],
        "expected": 7
      },
      {
        "id": "bs2-2",
        "label": "Sample 2: [1,2,3,4,5]",
        "args": [
          [
            1,
            2,
            3,
            4,
            5
          ]
        ],
        "expected": 4
      },
      {
        "id": "bs2-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            7,
            6,
            4,
            3,
            1
          ]
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "bs2-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            5
          ]
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-climbing-stairs": {
    "id": "oa-climbing-stairs",
    "assessmentId": "oa-adv-01",
    "functionNames": {
      "python": "climb_stairs",
      "cpp": "climbStairs",
      "java": "climbStairs",
      "javascript": "climbStairs"
    },
    "testCases": [
      {
        "id": "cs-1",
        "label": "Sample 1: n = 3",
        "args": [
          3
        ],
        "expected": 3
      },
      {
        "id": "cs-2",
        "label": "Sample 2: n = 5",
        "args": [
          5
        ],
        "expected": 8
      },
      {
        "id": "cs-3",
        "label": "Hidden Edge 1",
        "args": [
          1
        ],
        "expected": 1,
        "hidden": true
      },
      {
        "id": "cs-4",
        "label": "Hidden Edge 2",
        "args": [
          10
        ],
        "expected": 89,
        "hidden": true
      }
    ]
  },
  "oa-house-robber": {
    "id": "oa-house-robber",
    "assessmentId": "oa-adv-02",
    "functionNames": {
      "python": "house_robber",
      "cpp": "houseRobber",
      "java": "houseRobber",
      "javascript": "houseRobber"
    },
    "testCases": [
      {
        "id": "hr-1",
        "label": "Sample 1: [1, 2, 3, 1]",
        "args": [
          [
            1,
            2,
            3,
            1
          ]
        ],
        "expected": 4
      },
      {
        "id": "hr-2",
        "label": "Sample 2: [2, 7, 9, 3, 1]",
        "args": [
          [
            2,
            7,
            9,
            3,
            1
          ]
        ],
        "expected": 12
      },
      {
        "id": "hr-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            2,
            1,
            1,
            2
          ]
        ],
        "expected": 4,
        "hidden": true
      },
      {
        "id": "hr-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            10
          ]
        ],
        "expected": 10,
        "hidden": true
      }
    ]
  },
  "oa-coin-change": {
    "id": "oa-coin-change",
    "assessmentId": "oa-adv-03",
    "functionNames": {
      "python": "coin_change",
      "cpp": "coinChange",
      "java": "coinChange",
      "javascript": "coinChange"
    },
    "testCases": [
      {
        "id": "cc-1",
        "label": "Sample 1: [1,2,5], amount 11",
        "args": [
          [
            1,
            2,
            5
          ],
          11
        ],
        "expected": 3
      },
      {
        "id": "cc-2",
        "label": "Sample 2: [2], amount 3",
        "args": [
          [
            2
          ],
          3
        ],
        "expected": -1
      },
      {
        "id": "cc-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            1,
            3,
            4
          ],
          6
        ],
        "expected": 2,
        "hidden": true
      },
      {
        "id": "cc-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            1
          ],
          0
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-lis": {
    "id": "oa-lis",
    "assessmentId": "oa-adv-04",
    "functionNames": {
      "python": "length_of_lis",
      "cpp": "lengthOfLIS",
      "java": "lengthOfLIS",
      "javascript": "lengthOfLIS"
    },
    "testCases": [
      {
        "id": "lis-1",
        "label": "Sample 1: [10,9,2,5,3,7,101,18]",
        "args": [
          [
            10,
            9,
            2,
            5,
            3,
            7,
            101,
            18
          ]
        ],
        "expected": 4
      },
      {
        "id": "lis-2",
        "label": "Sample 2: [0,1,0,3,2,3]",
        "args": [
          [
            0,
            1,
            0,
            3,
            2,
            3
          ]
        ],
        "expected": 4
      },
      {
        "id": "lis-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            7,
            7,
            7,
            7
          ]
        ],
        "expected": 1,
        "hidden": true
      },
      {
        "id": "lis-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            5,
            4,
            3,
            2,
            1
          ]
        ],
        "expected": 1,
        "hidden": true
      }
    ]
  },
  "oa-lcs": {
    "id": "oa-lcs",
    "assessmentId": "oa-adv-05",
    "functionNames": {
      "python": "longest_common_subseq",
      "cpp": "longestCommonSubseq",
      "java": "longestCommonSubseq",
      "javascript": "longestCommonSubseq"
    },
    "testCases": [
      {
        "id": "lcs-1",
        "label": "Sample 1: \"abcde\", \"ace\"",
        "args": [
          "abcde",
          "ace"
        ],
        "expected": 3
      },
      {
        "id": "lcs-2",
        "label": "Sample 2: \"abc\", \"def\"",
        "args": [
          "abc",
          "def"
        ],
        "expected": 0
      },
      {
        "id": "lcs-3",
        "label": "Hidden Edge 1",
        "args": [
          "abc",
          "abc"
        ],
        "expected": 3,
        "hidden": true
      },
      {
        "id": "lcs-4",
        "label": "Hidden Edge 2",
        "args": [
          "bsbininm",
          "jmjkbkjkv"
        ],
        "expected": 1,
        "hidden": true
      }
    ]
  },
  "oa-edit-distance": {
    "id": "oa-edit-distance",
    "assessmentId": "oa-adv-06",
    "functionNames": {
      "python": "edit_distance",
      "cpp": "editDistance",
      "java": "editDistance",
      "javascript": "editDistance"
    },
    "testCases": [
      {
        "id": "ed-1",
        "label": "Sample 1: \"horse\", \"ros\"",
        "args": [
          "horse",
          "ros"
        ],
        "expected": 3
      },
      {
        "id": "ed-2",
        "label": "Sample 2: \"intention\", \"execution\"",
        "args": [
          "intention",
          "execution"
        ],
        "expected": 5
      },
      {
        "id": "ed-3",
        "label": "Hidden Edge 1",
        "args": [
          "",
          "abc"
        ],
        "expected": 3,
        "hidden": true
      },
      {
        "id": "ed-4",
        "label": "Hidden Edge 2",
        "args": [
          "same",
          "same"
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-unique-paths": {
    "id": "oa-unique-paths",
    "assessmentId": "oa-adv-07",
    "functionNames": {
      "python": "unique_paths",
      "cpp": "uniquePaths",
      "java": "uniquePaths",
      "javascript": "uniquePaths"
    },
    "testCases": [
      {
        "id": "up-1",
        "label": "Sample 1: 3 x 7",
        "args": [
          3,
          7
        ],
        "expected": 28
      },
      {
        "id": "up-2",
        "label": "Sample 2: 3 x 2",
        "args": [
          3,
          2
        ],
        "expected": 3
      },
      {
        "id": "up-3",
        "label": "Hidden Edge 1",
        "args": [
          1,
          5
        ],
        "expected": 1,
        "hidden": true
      },
      {
        "id": "up-4",
        "label": "Hidden Edge 2",
        "args": [
          7,
          7
        ],
        "expected": 924,
        "hidden": true
      }
    ]
  },
  "oa-word-break": {
    "id": "oa-word-break",
    "assessmentId": "oa-adv-08",
    "functionNames": {
      "python": "word_break",
      "cpp": "wordBreak",
      "java": "wordBreak",
      "javascript": "wordBreak"
    },
    "testCases": [
      {
        "id": "wb-1",
        "label": "Sample 1: \"leetcode\", [\"leet\",\"code\"]",
        "args": [
          "leetcode",
          [
            "leet",
            "code"
          ]
        ],
        "expected": true
      },
      {
        "id": "wb-2",
        "label": "Sample 2: \"catsandog\", [\"cats\",\"dog\",\"sand\",\"and\",\"cat\"]",
        "args": [
          "catsandog",
          [
            "cats",
            "dog",
            "sand",
            "and",
            "cat"
          ]
        ],
        "expected": false
      },
      {
        "id": "wb-3",
        "label": "Hidden Edge 1",
        "args": [
          "applepenapple",
          [
            "apple",
            "pen"
          ]
        ],
        "expected": true,
        "hidden": true
      },
      {
        "id": "wb-4",
        "label": "Hidden Edge 2",
        "args": [
          "aaaaaaa",
          [
            "aaaa",
            "aaa"
          ]
        ],
        "expected": true,
        "hidden": true
      }
    ]
  },
  "oa-partition-subset": {
    "id": "oa-partition-subset",
    "assessmentId": "oa-adv-09",
    "functionNames": {
      "python": "can_partition",
      "cpp": "canPartition",
      "java": "canPartition",
      "javascript": "canPartition"
    },
    "testCases": [
      {
        "id": "ps-1",
        "label": "Sample 1: [1, 5, 11, 5]",
        "args": [
          [
            1,
            5,
            11,
            5
          ]
        ],
        "expected": true
      },
      {
        "id": "ps-2",
        "label": "Sample 2: [1, 2, 3, 5]",
        "args": [
          [
            1,
            2,
            3,
            5
          ]
        ],
        "expected": false
      },
      {
        "id": "ps-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            2,
            2,
            3,
            5
          ]
        ],
        "expected": false,
        "hidden": true
      },
      {
        "id": "ps-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            3,
            3,
            3,
            4,
            5
          ]
        ],
        "expected": true,
        "hidden": true
      }
    ]
  },
  "oa-number-islands": {
    "id": "oa-number-islands",
    "assessmentId": "oa-adv-10",
    "functionNames": {
      "python": "num_islands",
      "cpp": "numIslands",
      "java": "numIslands",
      "javascript": "numIslands"
    },
    "testCases": [
      {
        "id": "ni-1",
        "label": "Sample 1: 1 large island",
        "args": [
          [
            [
              1,
              1,
              1,
              1,
              0
            ],
            [
              1,
              1,
              0,
              1,
              0
            ],
            [
              1,
              1,
              0,
              0,
              0
            ],
            [
              0,
              0,
              0,
              0,
              0
            ]
          ]
        ],
        "expected": 1
      },
      {
        "id": "ni-2",
        "label": "Sample 2: 3 islands",
        "args": [
          [
            [
              1,
              1,
              0,
              0,
              0
            ],
            [
              1,
              1,
              0,
              0,
              0
            ],
            [
              0,
              0,
              1,
              0,
              0
            ],
            [
              0,
              0,
              0,
              1,
              1
            ]
          ]
        ],
        "expected": 3
      },
      {
        "id": "ni-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            [
              0,
              0
            ],
            [
              0,
              0
            ]
          ]
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "ni-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            [
              1,
              0,
              1
            ],
            [
              0,
              1,
              0
            ],
            [
              1,
              0,
              1
            ]
          ]
        ],
        "expected": 5,
        "hidden": true
      }
    ]
  },
  "oa-rotting-oranges": {
    "id": "oa-rotting-oranges",
    "assessmentId": "oa-adv-11",
    "functionNames": {
      "python": "oranges_rotting",
      "cpp": "orangesRotting",
      "java": "orangesRotting",
      "javascript": "orangesRotting"
    },
    "testCases": [
      {
        "id": "ro-1",
        "label": "Sample 1: 4 minutes",
        "args": [
          [
            [
              2,
              1,
              1
            ],
            [
              1,
              1,
              0
            ],
            [
              0,
              1,
              1
            ]
          ]
        ],
        "expected": 4
      },
      {
        "id": "ro-2",
        "label": "Sample 2: Unreachable (-1)",
        "args": [
          [
            [
              2,
              1,
              1
            ],
            [
              0,
              1,
              1
            ],
            [
              1,
              0,
              1
            ]
          ]
        ],
        "expected": -1
      },
      {
        "id": "ro-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            [
              0,
              2
            ]
          ]
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "ro-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            [
              2,
              1,
              2
            ]
          ]
        ],
        "expected": 1,
        "hidden": true
      }
    ]
  },
  "oa-course-schedule": {
    "id": "oa-course-schedule",
    "assessmentId": "oa-adv-12",
    "functionNames": {
      "python": "can_finish",
      "cpp": "canFinish",
      "java": "canFinish",
      "javascript": "canFinish"
    },
    "testCases": [
      {
        "id": "csch-1",
        "label": "Sample 1: 2, [[1,0]]",
        "args": [
          2,
          [
            [
              1,
              0
            ]
          ]
        ],
        "expected": true
      },
      {
        "id": "csch-2",
        "label": "Sample 2: 2, [[1,0],[0,1]]",
        "args": [
          2,
          [
            [
              1,
              0
            ],
            [
              0,
              1
            ]
          ]
        ],
        "expected": false
      },
      {
        "id": "csch-3",
        "label": "Hidden Edge 1",
        "args": [
          4,
          [
            [
              1,
              0
            ],
            [
              2,
              1
            ],
            [
              3,
              2
            ]
          ]
        ],
        "expected": true,
        "hidden": true
      },
      {
        "id": "csch-4",
        "label": "Hidden Edge 2",
        "args": [
          3,
          [
            [
              0,
              1
            ],
            [
              1,
              2
            ],
            [
              2,
              0
            ]
          ]
        ],
        "expected": false,
        "hidden": true
      }
    ]
  },
  "oa-network-delay": {
    "id": "oa-network-delay",
    "assessmentId": "oa-adv-13",
    "functionNames": {
      "python": "network_delay_time",
      "cpp": "networkDelayTime",
      "java": "networkDelayTime",
      "javascript": "networkDelayTime"
    },
    "testCases": [
      {
        "id": "nd-1",
        "label": "Sample 1: [[2,1,1],[2,3,1],[3,4,1]], n=4, k=2",
        "args": [
          [
            [
              2,
              1,
              1
            ],
            [
              2,
              3,
              1
            ],
            [
              3,
              4,
              1
            ]
          ],
          4,
          2
        ],
        "expected": 2
      },
      {
        "id": "nd-2",
        "label": "Sample 2: [[1,2,1]], n=2, k=2",
        "args": [
          [
            [
              1,
              2,
              1
            ]
          ],
          2,
          2
        ],
        "expected": -1
      },
      {
        "id": "nd-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            [
              1,
              2,
              5
            ],
            [
              1,
              3,
              2
            ],
            [
              3,
              2,
              1
            ]
          ],
          3,
          1
        ],
        "expected": 3,
        "hidden": true
      },
      {
        "id": "nd-4",
        "label": "Hidden Edge 2",
        "args": [
          [],
          1,
          1
        ],
        "expected": 0,
        "hidden": true
      }
    ]
  },
  "oa-kth-largest": {
    "id": "oa-kth-largest",
    "assessmentId": "oa-adv-14",
    "functionNames": {
      "python": "find_kth_largest",
      "cpp": "findKthLargest",
      "java": "findKthLargest",
      "javascript": "findKthLargest"
    },
    "testCases": [
      {
        "id": "kl-1",
        "label": "Sample 1: [3,2,1,5,6,4], k=2",
        "args": [
          [
            3,
            2,
            1,
            5,
            6,
            4
          ],
          2
        ],
        "expected": 5
      },
      {
        "id": "kl-2",
        "label": "Sample 2: [3,2,3,1,2,4,5,5,6], k=4",
        "args": [
          [
            3,
            2,
            3,
            1,
            2,
            4,
            5,
            5,
            6
          ],
          4
        ],
        "expected": 4
      },
      {
        "id": "kl-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            -1,
            -5,
            -2
          ],
          1
        ],
        "expected": -1,
        "hidden": true
      },
      {
        "id": "kl-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            42
          ],
          1
        ],
        "expected": 42,
        "hidden": true
      }
    ]
  },
  "oa-largest-rectangle": {
    "id": "oa-largest-rectangle",
    "assessmentId": "oa-adv-15",
    "functionNames": {
      "python": "largest_rectangle",
      "cpp": "largestRectangle",
      "java": "largestRectangle",
      "javascript": "largestRectangle"
    },
    "testCases": [
      {
        "id": "lr-1",
        "label": "Sample 1: [2,1,5,6,2,3]",
        "args": [
          [
            2,
            1,
            5,
            6,
            2,
            3
          ]
        ],
        "expected": 10
      },
      {
        "id": "lr-2",
        "label": "Sample 2: [2,4]",
        "args": [
          [
            2,
            4
          ]
        ],
        "expected": 4
      },
      {
        "id": "lr-3",
        "label": "Hidden Edge 1",
        "args": [
          [
            0,
            0,
            0
          ]
        ],
        "expected": 0,
        "hidden": true
      },
      {
        "id": "lr-4",
        "label": "Hidden Edge 2",
        "args": [
          [
            4,
            4,
            4,
            4
          ]
        ],
        "expected": 16,
        "hidden": true
      }
    ]
  }
}
