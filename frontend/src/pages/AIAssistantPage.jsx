import React, { useState } from 'react';
import { Bot, Mic, MicOff, Send, ShieldCheck, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getApiErrorMessage } from '../lib/api';
import { AIBadge } from '../components/ui/AIBadge';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { SourceCard } from '../components/ui/SourceCard';

const QUICK_QUESTIONS = [
  'What is your return and replacement policy?',
  'Same-day delivery charge evlo Trichy la?',
  'உங்கள் கடை திறக்கும் நேரம் என்ன?',
  'Do you provide helicopter roof delivery?',
];

export function AIAssistantPage() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);

  const ask = async (textToAsk) => {
    const q = (textToAsk ?? question).trim();
    if (q.length < 2) return;
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setQuestion('');
    setLoading(true);
    try {
      const res = await api.post('/ai/ask-business', { question: q });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.data.answer,
          sources: res.data.sources || [],
          grounded: res.data.grounded,
        },
      ]);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'AI is unavailable right now.');
      toast.error(msg);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: msg, sources: [], grounded: false, isError: true },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast.error('Voice input is not supported in this browser.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      toast.error('Could not capture voice input.');
    };
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setQuestion((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.start();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
          Ask Your Business (RAG Assistant)
        </h1>
        <p className="text-sm text-ink-muted">
          Answers strictly from your uploaded policies and FAQs — works across English, Tamil, and
          Tanglish.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 flex flex-col min-h-[520px]">
          <CardHeader
            title="Grounded Knowledge Chat"
            subtitle="Every answer cites the exact Knowledge Base chunk used"
            action={<AIBadge variant="draft" />}
          />

          <div className="flex-1 space-y-4 overflow-y-auto pr-1 max-h-[420px]">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                <div className="h-12 w-12 rounded-2xl bg-amethyst-soft text-amethyst flex items-center justify-center mb-3">
                  <Bot className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-ink">Try a question below</p>
                <p className="text-xs text-ink-muted mt-1 max-w-md">
                  Undocumented topics automatically return a safe &ldquo;I don&apos;t have this
                  information&rdquo; reply instead of guessing.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {QUICK_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => ask(q)}
                      className="text-xs px-3 py-1.5 rounded-full border border-borderWarm bg-ivory hover:bg-champagne-light/40 text-ink"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-amethyst text-white'
                        : m.isError
                          ? 'bg-rose-50 text-rubyStatus border border-rose-200'
                          : 'bg-ivory border border-borderWarm text-ink'
                    }`}
                  >
                    {m.role === 'assistant' && !m.isError && (
                      <div className="mb-1.5">
                        <Badge tone={m.grounded ? 'success' : 'warning'}>
                          {m.grounded ? 'Grounded in KB' : 'Not in Knowledge Base'}
                        </Badge>
                      </div>
                    )}
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  </div>
                  {m.sources?.length > 0 && (
                    <div className="mt-2 w-full max-w-[85%] space-y-2">
                      {m.sources.map((src, sIdx) => (
                        <SourceCard key={sIdx} source={src} />
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {loading && (
              <div className="text-xs text-ink-muted flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amethyst animate-pulse" />
                Searching Knowledge Base and drafting grounded answer...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
            className="mt-4 pt-3 border-t border-borderWarm flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask in English, Tamil, or Tanglish..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-borderWarm bg-ivory/60 text-sm"
            />
            <Button
              type="button"
              variant="secondary"
              onClick={toggleVoice}
              aria-label="Voice input"
              title="Voice input (Web Speech API)"
            >
              {listening ? <MicOff className="h-4 w-4 text-rubyStatus" /> : <Mic className="h-4 w-4" />}
            </Button>
            <Button type="submit" loading={loading}>
              <Send className="h-4 w-4" />
              Ask
            </Button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="flex items-center gap-2 text-amethyst font-semibold text-sm mb-2">
              <ShieldCheck className="h-4 w-4" />
              How RAG Grounding Works
            </div>
            <ol className="text-xs text-ink-muted space-y-2 list-decimal list-inside leading-relaxed">
              <li>Your question is converted to a 768-dim multilingual embedding (`gemini-embedding-001`).</li>
              <li>MySQL filters strictly by your authenticated <code className="text-ink">business_id</code>.</li>
              <li>Cosine similarity selects top chunks above the threshold (0.55).</li>
              <li>If no chunk matches, the assistant refuses to guess.</li>
            </ol>
          </Card>

          <Card>
            <p className="text-xs font-semibold text-ink mb-2">Quick Demo Prompts</p>
            <div className="space-y-2">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => ask(q)}
                  className="w-full text-left text-xs p-2.5 rounded-xl border border-borderWarm bg-ivory/60 hover:bg-champagne-light/30 text-ink"
                >
                  {q}
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
