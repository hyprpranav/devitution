import React, { useState } from 'react';
import { AIService } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { DataService } from '../../services/dataService';
import {
  Sparkles,
  Send,
  Bot,
  User,
  BookOpen,
  HelpCircle,
  Lightbulb,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

const SAMPLE_QUESTIONS = [
  'Explain Ohm\'s Law and factors affecting resistance',
  'How does a concave mirror form an enlarged virtual image?',
  'What are the key differences between exothermic and endothermic reactions?',
  'ஒளியியல் விதிகளை எளிமையாக விளக்குங்கள் (Optics in Tamil)',
];

export const StudentAITutor: React.FC = () => {
  const { user } = useAuth();
  const { language } = useLanguage();

  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  ) || DataService.getStudents()[0];

  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'msg-welcome',
      sender: 'ai',
      text:
        language === 'ta'
          ? `வணக்கம் ${student?.name || 'மாணவரே'}! நான் உங்கள் "Devitution AI" கற்றல் வழிகாட்டி. உங்கள் பாடங்களில் எந்த சந்தேகமாக இருந்தாலும் என்னிடம் கேட்கலாம்!`
          : `Hello ${student?.name || 'Student'}! I am your personal "Devitution AI" Study Assistant. Ask me to explain any difficult concept, solve a numerical step-by-step, or summarize key exam formulae!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const handleSend = async (queryText?: string) => {
    const q = queryText || inputQuery;
    if (!q.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setLoading(true);

    try {
      const response = await AIService.askStudyAssistant(
        q,
        {
          name: student?.name || 'Student',
          standardClass: student?.studyingClass || 'Class 10',
          subject: 'Science and Mathematics',
        },
        language
      );

      const aiMsg: ChatMessage = {
        id: 'msg-' + (Date.now() + 1),
        sender: 'ai',
        text: response,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-gradient-to-tr from-purple-600 to-indigo-600 text-white rounded-lg shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {language === 'ta' ? 'Devitution AI கற்றல் உதவியாளர்' : 'Devitution AI 24/7 Study Assistant'}
          </h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {language === 'ta'
            ? 'அறிவியல், கணிதம் மற்றும் இயற்பியல் சந்தேகங்களை எளிய தமிழில் அல்லது ஆங்கிலத்தில் உடனுக்குடன் தெளிவுபடுத்திக் கொள்ளுங்கள்'
            : 'Ask any academic question, solve numerical problems, learn derivations, and get exam tips in English or Tamil.'}
        </p>
      </div>

      {/* Chat Container */}
      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl shadow-sm flex flex-col h-[600px] overflow-hidden">
        {/* Chat History */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 max-w-2xl ${
                m.sender === 'user' ? 'ml-auto flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                  m.sender === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-300'
                }`}
              >
                {m.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`p-4 rounded-2xl text-xs leading-relaxed space-y-1 ${
                  m.sender === 'user'
                    ? 'bg-indigo-600 text-white rounded-tr-none'
                    : 'bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-100 rounded-tl-none border border-slate-100 dark:border-slate-700 whitespace-pre-line'
                }`}
              >
                <div>{m.text}</div>
                <span
                  className={`block text-[9px] font-mono text-right ${
                    m.sender === 'user' ? 'text-indigo-200' : 'text-slate-400'
                  }`}
                >
                  {m.timestamp}
                </span>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 max-w-lg">
              <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-600 flex items-center justify-center text-xs">
                <Bot className="w-4 h-4 animate-bounce" />
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl text-xs text-slate-400 italic">
                Devitution AI is analyzing concept and drafting explanation...
              </div>
            </div>
          )}
        </div>

        {/* Suggestion Chips */}
        <div className="px-6 py-2 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 flex gap-2 overflow-x-auto scrollbar-none text-[11px]">
          {SAMPLE_QUESTIONS.map((sq, i) => (
            <button
              key={i}
              onClick={() => handleSend(sq)}
              className="px-3 py-1 bg-white dark:bg-slate-800 hover:bg-indigo-50 border border-slate-200 dark:border-slate-700 rounded-full text-slate-600 dark:text-slate-300 whitespace-nowrap transition-colors"
            >
              {sq}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder={
                language === 'ta'
                  ? 'உங்கள் பாடக் கேள்வியை தமிழில் அல்லது ஆங்கிலத்தில் கேட்கவும்...'
                  : 'Ask your academic query in simple words...'
              }
              className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-2xl transition-colors shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
