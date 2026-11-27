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
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export const StudentAITutor: React.FC = () => {
  const { user } = useAuth();
  const { language } = useLanguage();

  const student = DataService.getStudents().find(
    (s) => s.studentId === user?.studentId || s.email === user?.email
  );

  const [inputQuery, setInputQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const handleSend = async (queryText?: string) => {
    const q = queryText || inputQuery;
    if (!q.trim() || loading) return;
    if (!student) {
      setError('Your Firebase student profile could not be found. Contact the administrator before using the tutor.');
      return;
    }

    setError('');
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
          name: student.name,
          standardClass: student.studyingClass,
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
      setError(e instanceof Error ? e.message : 'The AI tutor could not answer this question.');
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
          {!messages.length && !error && (
            <p className="text-center text-xs text-slate-400 pt-10">
              {student ? 'Ask your study question to begin.' : 'Your Firebase student profile is not available.'}
            </p>
          )}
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

        {/* Input Bar */}
        <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          {error && <div role="alert" className="mb-3 text-xs text-rose-600">{error}</div>}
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
              disabled={!student || loading}
              placeholder={
                language === 'ta'
                  ? 'உங்கள் பாடக் கேள்வியை தமிழில் அல்லது ஆங்கிலத்தில் கேட்கவும்...'
                  : 'Ask your academic query in simple words...'
              }
              className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!student || loading || !inputQuery.trim()}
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
