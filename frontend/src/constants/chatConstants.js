export const WELCOME_SUGGESTIONS = [
  {
    id: 'dijkstra',
    tag: 'Algorithms',
    title: 'Explain Dijkstra\'s Algorithm',
    subtitle: 'Step-by-step walkthrough & complexity',
    prompt: 'Explain Dijkstra\'s algorithm with a step-by-step example and time complexity.',
  },
  {
    id: 'bfs-dfs',
    tag: 'Compare',
    title: 'Compare BFS vs DFS',
    subtitle: 'Structured Markdown comparison table',
    prompt: 'Compare BFS vs DFS algorithm in a comprehensive comparison table contrasting queue/stack, complexity, and use cases.',
  },
  {
    id: 'asymptotic',
    tag: 'Fundamentals',
    title: 'Define Asymptotic Notations',
    subtitle: 'Definitions with mathematical bounds',
    prompt: 'Define Big-O, Big-Omega, and Big-Theta notations with mathematical definitions and intuition.',
  },
  {
    id: 'unit1',
    tag: 'Revision',
    title: 'Quick Revision of Unit 1',
    subtitle: 'Bullet review of core concepts',
    prompt: 'Give me a rapid revision summary of the core concepts in Unit 1 from my course notes.',
  },
  {
    id: 'dp-dc',
    tag: 'Concepts',
    title: 'Dynamic Programming vs Divide & Conquer',
    subtitle: 'Tabular difference with examples',
    prompt: 'What is the key difference between Dynamic Programming and Divide & Conquer? Explain with overlapping subproblems.',
  },
  {
    id: 'hinglish',
    tag: 'Hinglish',
    title: 'Explain in Simple Hinglish',
    subtitle: 'Clear concepts with colloquial intuition',
    prompt: 'Explain the core working of asymptotic analysis in simple Hinglish with practical real-world intuition.',
  },
];

export const FOLLOW_UP_CHIPS = [
  { id: 'example', label: 'Give a code example', prompt: 'Show a clean code implementation with comments for this.' },
  { id: 'detail', label: 'Go into deeper detail', prompt: 'Please expand on this with more technical depth, intuition, and edge cases.' },
  { id: 'table', label: 'Summarize in a table', prompt: 'Summarize the key differences and criteria in a Markdown comparison table.' },
  { id: 'quiz', label: 'Quiz me on this', prompt: 'Give me 3 practice questions to test my understanding of this topic.' },
  { id: 'hinglish', label: 'Explain in simple Hinglish', prompt: 'Can you explain this concept in simple conversational Hinglish?' },
];
