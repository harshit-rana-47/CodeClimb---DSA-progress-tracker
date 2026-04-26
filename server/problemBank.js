const topicConfigs = [
  {
    id: 'arrays',
    name: 'Arrays',
    accent: '#2563eb',
    description: 'Indexing, prefix sums, two pointers, intervals, and matrix traversal.',
    concepts: [
      'Two Sum',
      'Best Time to Buy and Sell Stock',
      'Product Except Self',
      'Maximum Subarray',
      'Merge Intervals',
      'Rotate Matrix',
      'Spiral Matrix',
      'Container With Most Water',
      'Trapping Rain Water',
      'Find Duplicate Number',
      'Subarray Sum Equals K'
    ],
    patterns: ['Core Pattern', 'Edge Case Drill', 'Interview Follow-up']
  },
  {
    id: 'strings',
    name: 'Strings',
    accent: '#0f766e',
    description: 'Sliding windows, hashing, parsing, tries, and character frequency work.',
    concepts: [
      'Valid Anagram',
      'Longest Substring Without Repeating Characters',
      'Minimum Window Substring',
      'Group Anagrams',
      'Valid Palindrome',
      'Encode and Decode Strings',
      'String Compression',
      'Longest Palindromic Substring',
      'Word Break',
      'Roman to Integer',
      'Repeated DNA Sequences'
    ],
    patterns: ['Core Pattern', 'Constraint Variant', 'Parsing Variant']
  },
  {
    id: 'linked-lists',
    name: 'Linked Lists',
    accent: '#7c3aed',
    description: 'Pointer manipulation, cycle detection, reversal, and list merging.',
    concepts: [
      'Reverse Linked List',
      'Merge Two Sorted Lists',
      'Linked List Cycle',
      'Remove Nth Node From End',
      'Reorder List',
      'Add Two Numbers',
      'Copy List With Random Pointer',
      'LRU Cache List',
      'Palindrome Linked List',
      'Sort List',
      'Intersection of Two Lists'
    ],
    patterns: ['Core Pattern', 'Pointer Safety Drill', 'Follow-up Variant']
  },
  {
    id: 'stacks-queues',
    name: 'Stacks & Queues',
    accent: '#d97706',
    description: 'Monotonic stacks, expression parsing, BFS queues, and stream processing.',
    concepts: [
      'Valid Parentheses',
      'Min Stack',
      'Daily Temperatures',
      'Evaluate Reverse Polish Notation',
      'Largest Rectangle in Histogram',
      'Sliding Window Maximum',
      'Implement Queue Using Stacks',
      'Asteroid Collision',
      'Decode String',
      'Next Greater Element',
      'Design Hit Counter'
    ],
    patterns: ['Core Pattern', 'Monotonic Variant', 'Design Variant']
  },
  {
    id: 'trees',
    name: 'Trees',
    accent: '#16a34a',
    description: 'DFS, BFS, binary search trees, path problems, and serialization.',
    concepts: [
      'Maximum Depth of Binary Tree',
      'Invert Binary Tree',
      'Validate Binary Search Tree',
      'Lowest Common Ancestor',
      'Binary Tree Level Order Traversal',
      'Diameter of Binary Tree',
      'Path Sum',
      'Serialize and Deserialize Binary Tree',
      'Kth Smallest in BST',
      'Construct Tree from Traversals',
      'Trie Prefix Tree'
    ],
    patterns: ['Core Pattern', 'Recursive Variant', 'Iterative Variant']
  },
  {
    id: 'binary-search',
    name: 'Binary Search',
    accent: '#dc2626',
    description: 'Sorted search, answer-space search, rotated arrays, and boundaries.',
    concepts: [
      'Binary Search',
      'Search Rotated Sorted Array',
      'Find Minimum in Rotated Array',
      'First Bad Version',
      'Koko Eating Bananas',
      'Median of Two Sorted Arrays',
      'Search a 2D Matrix',
      'Find Peak Element',
      'Capacity to Ship Packages',
      'Split Array Largest Sum',
      'Time Based Key-Value Store'
    ],
    patterns: ['Core Pattern', 'Boundary Drill', 'Answer-Space Variant']
  },
  {
    id: 'graphs',
    name: 'Graphs',
    accent: '#0891b2',
    description: 'Traversal, shortest paths, topological ordering, and disjoint sets.',
    concepts: [
      'Number of Islands',
      'Clone Graph',
      'Course Schedule',
      'Pacific Atlantic Water Flow',
      'Rotting Oranges',
      'Word Ladder',
      'Network Delay Time',
      'Redundant Connection',
      'Graph Valid Tree',
      'Alien Dictionary',
      'Minimum Spanning Tree'
    ],
    patterns: ['Core Pattern', 'Traversal Variant', 'Weighted Variant']
  },
  {
    id: 'dynamic-programming',
    name: 'Dynamic Programming',
    accent: '#9333ea',
    description: 'State design, memoization, tabulation, subsequences, and optimization.',
    concepts: [
      'Climbing Stairs',
      'House Robber',
      'Coin Change',
      'Longest Increasing Subsequence',
      'Longest Common Subsequence',
      'Edit Distance',
      'Partition Equal Subset Sum',
      'Decode Ways',
      'Unique Paths',
      'Burst Balloons',
      'Regular Expression Matching'
    ],
    patterns: ['Core Pattern', 'State Compression Drill', 'Hard Follow-up']
  },
  {
    id: 'greedy',
    name: 'Greedy',
    accent: '#ca8a04',
    description: 'Local choice proofs, intervals, heaps, scheduling, and optimization.',
    concepts: [
      'Jump Game',
      'Gas Station',
      'Task Scheduler',
      'Meeting Rooms II',
      'Non-overlapping Intervals',
      'Partition Labels',
      'Hand of Straights',
      'Queue Reconstruction',
      'Merge Triplets',
      'Candy Distribution',
      'Minimum Number of Arrows'
    ],
    patterns: ['Core Pattern', 'Proof Drill', 'Heap Variant']
  },
  {
    id: 'backtracking',
    name: 'Backtracking',
    accent: '#e11d48',
    description: 'Search spaces, pruning, combinations, permutations, and constraint solving.',
    concepts: [
      'Subsets',
      'Combination Sum',
      'Permutations',
      'Generate Parentheses',
      'Word Search',
      'Palindrome Partitioning',
      'N-Queens',
      'Sudoku Solver',
      'Letter Combinations',
      'Restore IP Addresses',
      'Expression Add Operators'
    ],
    patterns: ['Core Pattern', 'Pruning Variant', 'Constraint Variant']
  }
];

const companies = ['Amazon', 'Google', 'Microsoft', 'Meta', 'Apple', 'Netflix', 'Adobe', 'Uber'];
const difficulties = ['Easy', 'Medium', 'Medium', 'Medium', 'Hard'];

export const topics = topicConfigs.map(({ id, name, accent, description }) => ({
  id,
  name,
  accent,
  description
}));

export const problems = topicConfigs.flatMap((topic, topicIndex) => {
  return Array.from({ length: 33 }, (_, index) => {
    const concept = topic.concepts[index % topic.concepts.length];
    const pattern = topic.patterns[Math.floor(index / topic.concepts.length) % topic.patterns.length];
    const difficulty = difficulties[(index + topicIndex) % difficulties.length];
    const order = topicIndex * 33 + index + 1;
    const id = `${topic.id}-${String(index + 1).padStart(2, '0')}`;
    const estimatedMinutes = difficulty === 'Easy' ? 25 : difficulty === 'Medium' ? 45 : 70;
    const premium = difficulty === 'Hard' && index % 3 === 0;

    return {
      id,
      order,
      title: `${concept}: ${pattern}`,
      topicId: topic.id,
      topic: topic.name,
      difficulty,
      estimatedMinutes,
      tags: [
        topic.name,
        concept.split(' ')[0],
        pattern.replace(' Variant', '').replace(' Drill', '')
      ],
      company: companies[(order + index) % companies.length],
      source: premium ? 'Premium Practice' : 'Core Sheet',
      url: `https://leetcode.com/problemset/?search=${encodeURIComponent(concept)}`,
      premium
    };
  });
});

export const problemById = new Map(problems.map((problem) => [problem.id, problem]));
