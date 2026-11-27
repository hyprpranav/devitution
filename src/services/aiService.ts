import { Question, QuestionType } from '../types';

export interface ExtractedQuestionResult {
  questionNumber: number;
  questionText: string;
  type: QuestionType;
  options?: string[];
  marks: number;
  section: string;
  suggestedAnswer?: string;
  explanation?: string;
}

let activeApiKey = (import.meta as any).env?.VITE_GEMINI_API_KEY || '';

export const AIService = {
  getApiKey: (): string => activeApiKey,

  setApiKey: (key: string) => {
    activeApiKey = key;
  },

  // 1. AI Question Paper Scanner / OCR Parser
  extractQuestionsFromText: async (
    rawText: string,
    subjectName: string
  ): Promise<ExtractedQuestionResult[]> => {
    const apiKey = AIService.getApiKey();

    if (apiKey) {
        const prompt = `You are an expert academic OCR and question paper extraction AI for Indian CBSE and State Board examinations.
Analyze the following raw scanned text or OCR transcript from an uploaded question paper for subject "${subjectName}".
Extract all individual questions, identifying:
- questionNumber (integer)
- questionText (clear clean string)
- type ("mcq" | "multiple" | "true_false" | "short" | "descriptive")
- options (array of strings if MCQ, e.g. ["A. Option 1", "B. Option 2", ...])
- marks (integer, default 1 for MCQ, 2 or 5 for descriptive if not specified)
- section (e.g. "Section A", "Part 1", etc.)
- suggestedAnswer (string if deducible)
- explanation (short reasoning)

Return ONLY a valid JSON array matching the structure:
[
  {
    "questionNumber": 1,
    "questionText": "...",
    "type": "mcq",
    "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
    "marks": 1,
    "section": "Section A",
    "suggestedAnswer": "...",
    "explanation": "..."
  }
]

Question Paper Text:
${rawText}
`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );

        if (!response.ok) throw new Error(`Gemini question extraction failed (${response.status}).`);
        const data = await response.json();
        const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!content) throw new Error('Gemini returned no extracted question data.');
        return JSON.parse(content);
    }

    return AIService.parseTextHeuristically(rawText, subjectName);
  },

  extractQuestionsFromFile: async (
    file: File,
    subjectName: string
  ): Promise<ExtractedQuestionResult[]> => {
    const apiKey = AIService.getApiKey();
    if (!apiKey) throw new Error('Configure a Gemini API key to scan PDF and image question papers.');
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      throw new Error('Only PDF and image question papers can be scanned.');
    }
    if (file.size > 20 * 1024 * 1024) {
      throw new Error('Question-paper scans must be 20 MB or smaller.');
    }

    const encoded = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result;
        if (typeof result !== 'string') {
          reject(new Error('Could not read the selected question-paper file.'));
          return;
        }
        resolve(result.slice(result.indexOf(',') + 1));
      };
      reader.onerror = () => reject(new Error('Could not read the selected question-paper file.'));
      reader.readAsDataURL(file);
    });

    const prompt = `Extract all questions from this question paper for subject "${subjectName}". Return only a JSON array with questionNumber, questionText, type, options, marks, section, suggestedAnswer, and explanation.`;
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inline_data: { mime_type: file.type, data: encoded } },
            ],
          }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    if (!response.ok) throw new Error(`Gemini question-paper scan failed (${response.status}).`);
    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) throw new Error('Gemini returned no extracted question data.');
    return JSON.parse(content);
  },

  // Heuristic parser for question paper text
  parseTextHeuristically: (text: string, subjectName: string): ExtractedQuestionResult[] => {
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const results: ExtractedQuestionResult[] = [];

    let currentQ: Partial<ExtractedQuestionResult> | null = null;
    let currentOptions: string[] = [];
    let currentSection = 'Section A';
    let qCounter = 1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Check section headers
      if (/^(SECTION|PART|பிரிவு)\s+[A-Z0-9]/i.test(line)) {
        currentSection = line;
        continue;
      }

      // Check question starter: e.g. "1.", "Q1.", "Q.1", "1)", "(1)"
      const qMatch = line.match(/^(?:Q\.?|Question\s*)?(\d+)[\.\)\-\:]\s*(.+)/i);
      if (qMatch) {
        if (currentQ && currentQ.questionText) {
          results.push(AIService.finalizeParsedQuestion(currentQ, currentOptions, currentSection));
        }

        const qNum = parseInt(qMatch[1], 10) || qCounter++;
        const qText = qMatch[2].trim();

        currentQ = {
          questionNumber: qNum,
          questionText: qText,
          marks: 1,
          section: currentSection,
          type: 'mcq',
        };
        currentOptions = [];
        continue;
      }

      // Check option pattern: e.g. "A.", "(a)", "A)", "[A]"
      const optMatch = line.match(/^[\(\[]?([A-D|a-d])[\)\.\:\-\]]\s*(.+)/);
      if (optMatch && currentQ) {
        currentOptions.push(`${optMatch[1].toUpperCase()}. ${optMatch[2].trim()}`);
        continue;
      }

      // Append multi-line question text or instructions
      if (currentQ) {
        // Check for marks in line: "[2 Marks]", "(5M)", "3 marks"
        const marksMatch = line.match(/\[?(\d+)\s*(?:marks?|m)\]?/i);
        if (marksMatch) {
          currentQ.marks = parseInt(marksMatch[1], 10);
        } else if (currentOptions.length === 0) {
          currentQ.questionText += ' ' + line;
        }
      }
    }

    if (currentQ && currentQ.questionText) {
      results.push(AIService.finalizeParsedQuestion(currentQ, currentOptions, currentSection));
    }

    return results;
  },

  finalizeParsedQuestion: (
    q: Partial<ExtractedQuestionResult>,
    options: string[],
    section: string
  ): ExtractedQuestionResult => {
    const isMcq = options.length >= 2;
    const isTrueFalse =
      options.length === 2 &&
      options.some((o) => /true/i.test(o)) &&
      options.some((o) => /false/i.test(o));

    let type: QuestionType = 'descriptive';
    if (isTrueFalse) type = 'true_false';
    else if (isMcq) type = 'mcq';
    else if ((q.marks || 1) <= 2) type = 'short';

    return {
      questionNumber: q.questionNumber || 1,
      questionText: q.questionText || '',
      type,
      options: options.length > 0 ? options : undefined,
      marks: q.marks || (type === 'mcq' ? 1 : type === 'short' ? 2 : 5),
      section: q.section || section,
      suggestedAnswer: options.length > 0 ? options[0] : undefined,
      explanation: 'Extracted automatically from document scanning.',
    };
  },

  // 2. AI Question & Quiz Generator
  generateQuestionsFromTopic: async (
    topicOrNotes: string,
    subject: string,
    count: number = 5,
    difficulty: 'easy' | 'medium' | 'hard' = 'medium'
  ): Promise<Question[]> => {
    const apiKey = AIService.getApiKey();

    if (!apiKey) throw new Error('Configure a Gemini API key to generate questions.');
    {
        const prompt = `Generate ${count} high quality ${difficulty} questions for subject "${subject}" based on topic/notes: "${topicOrNotes}".
Include a mix of MCQs and short answer questions suitable for Class 10/12 exams.
Return JSON array with structure:
[
  {
    "id": "gen-1",
    "subjectId": "${subject}",
    "questionNumber": 1,
    "questionText": "...",
    "type": "mcq",
    "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
    "correctAnswer": "A. ...",
    "marks": 1,
    "section": "Section A",
    "explanation": "...",
    "difficulty": "${difficulty}"
  }
]`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );

        if (!response.ok) throw new Error(`Gemini question generation failed (${response.status}).`);
        const data = await response.json();
        const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!content) throw new Error('Gemini returned no generated questions.');
        return JSON.parse(content);
    }
  },

  // 3. AI Study Assistant Chatbot
  askStudyAssistant: async (
    query: string,
    studentContext: { name: string; standardClass: string; subject?: string },
    language: 'en' | 'ta' = 'en'
  ): Promise<string> => {
    const apiKey = AIService.getApiKey();

    if (!apiKey) throw new Error('Configure a Gemini API key to use the AI tutor.');
    {
        const langInstruction =
          language === 'ta'
            ? 'Respond in clear, friendly Tamil (தமிழ்) with English technical terms in parentheses.'
            : 'Respond in clear, engaging, educational English with step-by-step explanations.';

        const prompt = `You are "Devitution AI", an encouraging, intelligent academic tutor assisting student ${studentContext.name} studying in ${studentContext.standardClass}.
${langInstruction}
Explain the concept simply, use bullet points, give a real-world example, and provide a quick 1-line memory tip.

Student Question:
${query}
`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
            }),
          }
        );

        if (!response.ok) throw new Error(`Gemini tutor request failed (${response.status}).`);
        const data = await response.json();
        const answer = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof answer !== 'string' || !answer.trim()) throw new Error('Gemini returned an empty answer.');
        return answer;
    }
  },

  // 4. AI Answer Evaluation Assistant for administrators
  evaluateDescriptiveAnswer: async (
    question: string,
    studentAnswer: string,
    maxMarks: number,
    rubric?: string
  ): Promise<{ suggestedScore: number; feedback: string; keyPointsCovered: string[]; missingPoints: string[] }> => {
    const apiKey = AIService.getApiKey();

    if (!apiKey) throw new Error('Configure a Gemini API key to evaluate answers.');
    {
        const prompt = `You are an expert exam evaluator. Grade this student answer:
Question: ${question}
Max Marks: ${maxMarks}
Student Answer: ${studentAnswer}
Rubric/Expected: ${rubric || 'Standard board answer key'}

Provide a JSON evaluation:
{
  "suggestedScore": number,
  "feedback": "constructive 2-sentence feedback",
  "keyPointsCovered": ["point 1", "point 2"],
  "missingPoints": ["missing point 1"]
}`;

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );

        if (!response.ok) throw new Error(`Gemini answer evaluation failed (${response.status}).`);
        const data = await response.json();
        const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!content) throw new Error('Gemini returned no evaluation data.');
        return JSON.parse(content);
    }
  },
};
