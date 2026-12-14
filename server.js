const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data', 'progress.json');
const DEFAULT_OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'llama3.2:1b';
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';

app.use(express.json());
app.use(
  express.static(path.join(__dirname, 'public'), {
    etag: false,
    lastModified: false,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
  })
);

const QUESTION_BANK = [
  {
    id: 'q1',
    topic: 'Algorithms & Complexity',
    difficulty: 'Foundational',
    question: 'What is the worst-case time complexity of Binary Search on a sorted array of n elements?',
    options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
    answer: 'O(log n)',
    hints: [
      'Hint 1: Think about how much of the remaining array is eliminated after each comparison.',
      'Hint 2: Binary search repeatedly divides the search interval in half (n -> n/2 -> n/4 -> ... -> 1).',
      'Concept Summary: Halving a dataset of size n takes log₂(n) steps, giving O(log n) worst-case time.'
    ]
  },
  {
    id: 'q2',
    topic: 'Algorithms & Complexity',
    difficulty: 'Intermediate',
    question: 'Which sorting algorithm has an average-case time complexity of O(n log n) and uses divide-and-conquer without extra merge arrays?',
    options: ['Bubble Sort', 'Insertion Sort', 'Quick Sort', 'Selection Sort'],
    answer: 'Quick Sort',
    hints: [
      'Hint 1: Eliminate the O(n²) algorithms first—Bubble, Insertion, and Selection all use nested loops.',
      'Hint 2: Look for the algorithm that picks a "pivot" element and partitions the array in-place.',
      'Concept Summary: Quick Sort partitions elements around a pivot in-place with an average complexity of O(n log n).'
    ]
  },
  {
    id: 'q3',
    topic: 'Data Structures',
    difficulty: 'Foundational',
    question: 'Which data structure follows the Last-In, First-Out (LIFO) principle and is used for function call management?',
    options: ['Queue', 'Stack', 'Linked List', 'Hash Table'],
    answer: 'Stack',
    hints: [
      'Hint 1: Picture a pile of plates where you can only add or remove from the very top.',
      'Hint 2: Operations are called PUSH (insert) and POP (remove).',
      'Concept Summary: A Stack operates on LIFO (Last-In, First-Out), making it ideal for recursion and call stacks.'
    ]
  },
  {
    id: 'q4',
    topic: 'Data Structures',
    difficulty: 'Intermediate',
    question: 'What is the average time complexity for searching a key in a well-implemented Hash Table?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    answer: 'O(1)',
    hints: [
      'Hint 1: A hash function computes the exact memory index directly from the key.',
      'Hint 2: Because you jump straight to the bucket without scanning elements, lookup time does not grow with n.',
      'Concept Summary: Direct index computation gives Hash Tables O(1) constant average-time lookup.'
    ]
  },
  {
    id: 'q5',
    topic: 'Artificial Intelligence',
    difficulty: 'Foundational',
    question: 'In Supervised Machine Learning, what distinguishes Classification from Regression?',
    options: [
      'Classification uses unlabeled data while Regression uses labeled data',
      'Classification predicts discrete categories while Regression predicts continuous numerical values',
      'Classification only works on images while Regression only works on text',
      'There is no mathematical difference between them'
    ],
    answer: 'Classification predicts discrete categories while Regression predicts continuous numerical values',
    hints: [
      'Hint 1: Both Classification and Regression are Supervised Learning (both use labeled training data).',
      'Hint 2: Think of Spam vs. Not Spam (categories) versus predicting a student exam score from 0 to 100 (numbers).',
      'Concept Summary: Classification outputs discrete class labels; Regression outputs continuous numeric quantities.'
    ]
  },
  {
    id: 'q6',
    topic: 'Artificial Intelligence',
    difficulty: 'Intermediate',
    question: 'Why do Adaptive Tutoring Systems use Knowledge Tracing instead of a single static final exam?',
    options: [
      'To replace all lecturers permanently',
      'To continuously estimate a learner’s mastery probability per concept and adapt instruction in real time',
      'To make quizzes longer for every student',
      'To store student passwords securely'
    ],
    answer: 'To continuously estimate a learner’s mastery probability per concept and adapt instruction in real time',
    hints: [
      'Hint 1: Consider the core problem of one-size-fits-all teaching—waiting until the end of semester is too late.',
      'Hint 2: Knowledge Tracing updates a student’s skill state after every single question attempt.',
      'Concept Summary: Knowledge Tracing tracks concept-level mastery dynamically so the system can remediate weak areas immediately.'
    ]
  }
];

const ADAPTIVE_MODULES = {
  'Algorithms & Complexity': {
    remedial: {
      level: 'Remedial Foundation Mode (< 60%)',
      summary: 'Start with visual intuition: Big-O counts how steps grow as input size (n) grows. Halving each step gives O(log n); scanning one by one gives O(n).',
      drillTip: 'Practice spotting halving vs. linear loops before memorizing formulas.'
    },
    standard: {
      level: 'Standard Mastery Mode (60% – 79%)',
      summary: 'Solid baseline. Compare best, average, and worst-case trade-offs across Divide-and-Conquer algorithms like Merge Sort and Quick Sort.',
      drillTip: 'Check space complexity alongside time complexity.'
    },
    advanced: {
      level: 'Advanced Enrichment Mode (≥ 80%)',
      summary: 'Strong grasp! Tackle recurrence relations (Master Theorem) and amortized analysis on dynamic arrays and graph traversals.',
      drillTip: 'Try combining recursion trees with dynamic programming.'
    }
  },
  'Data Structures': {
    remedial: {
      level: 'Remedial Foundation Mode (< 60%)',
      summary: 'Think of data structures as containers with clear rules: Stack = LIFO (last in, first out), Queue = FIFO (first in, first out), Hash Table = direct key-to-index lookup.',
      drillTip: 'Sketch 4-item diagrams and trace push/pop or enqueue/dequeue step by step.'
    },
    standard: {
      level: 'Standard Mastery Mode (60% – 79%)',
      summary: 'Good foundation. Focus on hash collision handling (chaining vs. open addressing) and pointer updates in linked lists.',
      drillTip: 'Compare lookup vs. insertion speed across arrays, lists, and hash tables.'
    },
    advanced: {
      level: 'Advanced Enrichment Mode (≥ 80%)',
      summary: 'High mastery! Explore balanced trees (AVL / Red-Black), heaps/priority queues, and graph representations.',
      drillTip: 'Work through multi-structure design trade-offs.'
    }
  },
  'Artificial Intelligence': {
    remedial: {
      level: 'Remedial Foundation Mode (< 60%)',
      summary: 'Core idea: Supervised Learning learns from labeled examples. Classification outputs categories/labels; Regression outputs continuous numbers.',
      drillTip: 'Ask: "Is the prediction a label/class or a continuous number?"'
    },
    standard: {
      level: 'Standard Mastery Mode (60% – 79%)',
      summary: 'Good grasp. Explore how Knowledge Tracing updates mastery probability using guess and slip rates.',
      drillTip: 'Review overfitting vs. underfitting and train/validation splits.'
    },
    advanced: {
      level: 'Advanced Enrichment Mode (≥ 80%)',
      summary: 'Mastery achieved! Explore Deep Knowledge Tracing and syllabus-grounded RAG/Socratic tutoring guardrails.',
      drillTip: 'Evaluate hallucination prevention and pedagogical alignment.'
    }
  }
};

function buildRecord(name, matric, nickname, masteryMap) {
  const cleanNick = (nickname && nickname.trim()) || name.trim().split(' ')[0];
  const key = matric.trim().toUpperCase();
  const recommendations = Object.keys(ADAPTIVE_MODULES).map((topic) => {
    const score = Number.isFinite(masteryMap[topic]) ? masteryMap[topic] : 50;
    let tier = 'standard';
    let status = 'Developing';
    if (score < 60) {
      tier = 'remedial';
      status = 'Weak Area — Remediation Needed';
    } else if (score >= 80) {
      tier = 'advanced';
      status = 'Mastered — Ready for Enrichment';
    }
    return {
      topic,
      score,
      status,
      ...ADAPTIVE_MODULES[topic][tier]
    };
  });

  const overallScore = Math.round(
    recommendations.reduce((acc, item) => acc + item.score, 0) / recommendations.length
  );

  return {
    name: name.trim(),
    matric: key,
    nickname: cleanNick,
    overallScore,
    mastery: masteryMap,
    recommendations,
    history: [],
    updatedAt: new Date().toISOString()
  };
}

const SEED_STUDENTS = {
  U24CS1001: buildRecord('Amina Bello', 'U24CS1001', 'Amina', {
    'Algorithms & Complexity': 100,
    'Data Structures': 50,
    'Artificial Intelligence': 50
  }),
  U24CS1002: buildRecord('Ibrahim Musa', 'U24CS1002', 'Ibro', {
    'Algorithms & Complexity': 50,
    'Data Structures': 100,
    'Artificial Intelligence': 0
  }),
  U24CS1003: buildRecord('Zainab Yusuf', 'U24CS1003', 'Zee', {
    'Algorithms & Complexity': 100,
    'Data Structures': 100,
    'Artificial Intelligence': 100
  })
};

let memoryStudents = { ...SEED_STUDENTS };

function readDB() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
      const initial = { students: { ...SEED_STUDENTS } };
      fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2));
      memoryStudents = { ...initial.students };
      return initial;
    }
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    const merged = {
      students: {
        ...SEED_STUDENTS,
        ...(parsed.students || {})
      }
    };
    memoryStudents = { ...merged.students };
    return merged;
  } catch (_) {
    return { students: { ...memoryStudents } };
  }
}

function writeDB(data) {
  memoryStudents = { ...(data.students || {}) };
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify({ students: memoryStudents }, null, 2));
  } catch (err) {
    console.warn('Could not write progress.json (using in-memory store):', err.message);
  }
}

readDB();

async function queryGroq(systemPrompt, userPrompt, timeoutMs = 20000, maxTokens = 180) {
  if (!GROQ_API_KEY) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.6,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    clearTimeout(timer);

    if (!res.ok) {
      const errText = await res.text();
      console.error(`Groq HTTP ${res.status} in ${Date.now() - start}ms:`, errText);
      return null;
    }

    const data = await res.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : null;

    console.log(`Groq replied in ${Date.now() - start}ms (${GROQ_MODEL})`);
    return content ? content.trim() : null;
  } catch (err) {
    clearTimeout(timer);
    console.error(`Groq error after ${Date.now() - start}ms:`, err.name, err.message);
    return null;
  }
}

async function queryOllama(prompt, model = DEFAULT_MODEL, timeoutMs = 60000, maxTokens = 160) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(`${DEFAULT_OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: model || DEFAULT_MODEL,
        stream: false,
        keep_alive: '15m',
        options: {
          num_predict: maxTokens,
          temperature: 0.6
        },
        prompt
      })
    });
    clearTimeout(timer);
    if (!res.ok) {
      console.error(`Ollama HTTP ${res.status} in ${Date.now() - start}ms`);
      return null;
    }
    const data = await res.json();
    console.log(`Ollama replied in ${Date.now() - start}ms (${model})`);
    return data && data.response ? data.response.trim() : null;
  } catch (err) {
    clearTimeout(timer);
    console.error(`Ollama timeout/error after ${Date.now() - start}ms:`, err.name, err.message);
    return null;
  }
}

app.get('/api/ollama-status', async (req, res) => {
  if (GROQ_API_KEY) {
    return res.json({
      online: true,
      provider: 'groq',
      model: GROQ_MODEL,
      installedModels: [GROQ_MODEL],
      url: 'https://api.groq.com/openai/v1/chat/completions'
    });
  }

  const model = (req.query.model || DEFAULT_MODEL).trim();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const r = await fetch(`${DEFAULT_OLLAMA_URL}/api/tags`, { signal: controller.signal });
    clearTimeout(timer);
    if (!r.ok) return res.json({ online: false, model, url: DEFAULT_OLLAMA_URL });
    const tagData = await r.json();
    const models = (tagData.models || []).map((m) => m.name);
    res.json({
      online: true,
      provider: 'ollama',
      model,
      installedModels: models,
      url: DEFAULT_OLLAMA_URL
    });
  } catch (_) {
    clearTimeout(timer);
    res.json({ online: false, provider: 'ollama', model, installedModels: [], url: DEFAULT_OLLAMA_URL });
  }
});

app.get('/api/demo-users', (req, res) => {
  res.json(
    Object.values(SEED_STUDENTS).map((u) => ({
      name: u.name,
      matric: u.matric,
      nickname: u.nickname,
      overallScore: u.overallScore
    }))
  );
});

app.get('/api/questions', (req, res) => {
  res.json(QUESTION_BANK);
});

app.get('/api/profile/:matric', (req, res) => {
  const db = readDB();
  const key = req.params.matric.trim().toUpperCase();
  res.json(db.students[key] || SEED_STUDENTS[key] || null);
});

app.post('/api/evaluate', (req, res) => {
  const { name, matric, nickname, responses } = req.body;
  if (!name || !matric || !Array.isArray(responses)) {
    return res.status(400).json({ error: 'Full name, matric number, and responses are required.' });
  }

  const cleanNick = (nickname && nickname.trim()) || name.trim().split(' ')[0];
  const topicStats = {};
  let totalCorrect = 0;

  QUESTION_BANK.forEach((q) => {
    if (!topicStats[q.topic]) {
      topicStats[q.topic] = { correct: 0, total: 0 };
    }
    topicStats[q.topic].total += 1;

    const userResp = responses.find((r) => r.questionId === q.id);
    if (userResp && userResp.selected === q.answer) {
      topicStats[q.topic].correct += 1;
      totalCorrect += 1;
    }
  });

  const mastery = {};
  const recommendations = [];

  Object.keys(topicStats).forEach((topic) => {
    const { correct, total } = topicStats[topic];
    const score = Math.round((correct / total) * 100);
    mastery[topic] = score;

    let tier = 'standard';
    let status = 'Developing';
    if (score < 60) {
      tier = 'remedial';
      status = 'Weak Area — Remediation Needed';
    } else if (score >= 80) {
      tier = 'advanced';
      status = 'Mastered — Ready for Enrichment';
    }

    recommendations.push({
      topic,
      score,
      status,
      ...ADAPTIVE_MODULES[topic][tier]
    });
  });

  const overallScore = Math.round((totalCorrect / QUESTION_BANK.length) * 100);
  const key = matric.trim().toUpperCase();

  const db = readDB();
  const existing = db.students[key];

  const studentRecord = {
    name: name.trim(),
    matric: key,
    nickname: cleanNick,
    overallScore,
    mastery,
    recommendations,
    history: existing && Array.isArray(existing.history) ? existing.history : [],
    updatedAt: new Date().toISOString()
  };

  db.students[key] = studentRecord;
  writeDB(db);

  res.json(studentRecord);
});

app.post('/api/tutor', async (req, res) => {
  const {
    questionId,
    hintStep = 1,
    studentQuery = '',
    weakTopics = [],
    nickname = 'Friend',
    matric = '',
    model = DEFAULT_MODEL
  } = req.body;

  const q = QUESTION_BANK.find((item) => item.id === questionId);

  if (studentQuery && studentQuery.trim().length > 0) {
    const weakNote = weakTopics.length ? ` Weak areas: ${weakTopics.join(', ')}.` : '';
    const systemPrompt = `You are a friendly, sharp Socratic CS tutor for ${nickname}.${weakNote} Address ${nickname} naturally, keep replies concise (2-3 short sentences), do NOT give away the final answer directly, and end with one clear guiding question.`;
    const userPrompt = studentQuery.trim();

    let reply = await queryGroq(systemPrompt, userPrompt);
    let source = `Groq (${GROQ_MODEL}) • Socratic Mode`;

    if (!reply) {
      const ollamaPrompt = `${systemPrompt}\nStudent asks: ${userPrompt}`;
      reply = await queryOllama(ollamaPrompt, model, 60000, 160);
      source = reply ? `Ollama (${model}) • Socratic Mode` : 'Socratic Engine (Fallback)';
    }

    if (!reply) {
      const lower = userPrompt.toLowerCase();
      if (lower.includes('big o') || lower.includes('complexity') || lower.includes('binary')) {
        reply = `Hey ${nickname}, think about how steps grow when input size doubles. Halving a sorted list each step gives O(log n). What happens if you check every element one by one?`;
      } else if (lower.includes('stack') || lower.includes('queue') || lower.includes('hash')) {
        reply = `Hey ${nickname}, compare exit order: a Stack pops the newest item first (LIFO), while a Queue dequeues the oldest first (FIFO). Which fits function call returns?`;
      } else if (lower.includes('ai') || lower.includes('tracing') || lower.includes('supervised')) {
        reply = `Hey ${nickname}, Knowledge Tracing tracks mastery per concept over time. Does your problem predict a discrete category label or a continuous number?`;
      } else {
        reply = `Hey ${nickname}, let's break "${userPrompt}" down simply: what input goes in first, and what step transforms it? What do you spot first?`;
      }
    }

    if (matric) {
      const db = readDB();
      const key = matric.trim().toUpperCase();
      if (db.students[key]) {
        db.students[key].history = (db.students[key].history || []).slice(-12).concat([
          { user: userPrompt, ai: reply, source }
        ]);
        writeDB(db);
      }
    }

    return res.json({ source, reply });
  }

  if (!q) {
    return res.status(404).json({ error: 'Question not found.' });
  }

  const index = Math.min(Math.max(Number(hintStep) - 1, 0), q.hints.length - 1);
  res.json({
    source: `Socratic Hint ${index + 1}/${q.hints.length} for ${nickname}`,
    reply: q.hints[index],
    hasMoreHints: index < q.hints.length - 1
  });
});

app.listen(PORT, () => {
  console.log(`AFIT Adaptive Learning Prototype running at http://localhost:${PORT}`);
});