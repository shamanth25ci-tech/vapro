/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Brain, 
  ArrowRight, 
  Loader2, 
  BookOpen, 
  CheckCircle2, 
  HelpCircle, 
  FileText, 
  RotateCcw, 
  ChevronRight,
  Lightbulb,
  XCircle,
  Trophy
} from "lucide-react";
import { generateStudyPlan, evaluateAnswer, getQuickHint } from "./services/geminiService";

const SUGGESTED_TOPICS = [
  "Arrays & Hashing", "Linked Lists", "Stacks & Queues", "Graph Theory",
  "Sorting Algorithms", "PostgreSQL", "OOP Principles", "Recursion",
  "Concurrency", "Operating Systems"
];

// --- Components ---

function Particles() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {[...Array(15)].map((_, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-brand-primary/10 blur-xl animate-float"
          style={{
            width: `${20 + (i % 5) * 30}px`,
            height: `${20 + (i % 5) * 30}px`,
            left: `${(i * 41 + 7) % 100}%`,
            top: `${(i * 23 + 13) % 100}%`,
            animationDelay: `${i * 0.5}s`,
            animationDuration: `${7 + (i % 3) * 2}s`
          }}
        />
      ))}
    </div>
  );
}

// --- Screens ---

function TopicScreen({ onStart }: { onStart: (data: any) => void; key?: string }) {
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleStart = async (t?: string) => {
    const chosen = (t || topic).trim();
    if (!chosen) {
      setError("Please enter or select a topic.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const plan = await generateStudyPlan(chosen);
      onStart(plan);
    } catch (err: any) {
      console.error("Study Plan Generation Error:", err);
      setError(err?.message || "Failed to generate plan. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-screen flex flex-col items-center justify-center p-6 text-center"
    >
      <div className="mb-12">
        <motion.div 
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 4, repeat: Infinity }}
          className="w-20 h-20 bg-brand-primary/20 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-brand-primary/30"
        >
          <Brain className="w-12 h-12 text-brand-primary" />
        </motion.div>
        <h1 className="font-serif text-5xl md:text-6xl text-brand-secondary mb-4 tracking-tight grayscale-100 contrast-125">
          Learn by Doing
        </h1>
        <p className="font-mono text-sm text-brand-secondary/60">
          Master Computer Science through active recall.
        </p>
      </div>

      <div className="w-full max-w-lg bg-white/[0.03] backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl">
        <div className="flex gap-2 mb-8">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleStart()}
            placeholder="Search topic (e.g. Binary Trees)..."
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-brand-secondary placeholder:text-white/20 focus:outline-none focus:border-brand-primary/50 transition-colors font-mono text-sm"
          />
          <button
            onClick={() => handleStart()}
            disabled={loading}
            className="bg-brand-primary text-brand-bg px-6 py-3 rounded-xl font-bold font-mono text-sm hover:brightness-110 active:scale-95 transition-all disabled:opacity-50 flex items-center gap-2 shadow-[0_0_20px_-5px_rgba(45,212,160,0.4)]"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><span className="hidden sm:inline">Go</span> <ArrowRight className="w-4 h-4" /></>}
          </button>
        </div>

        {error && <p className="text-red-400 text-xs font-mono mb-4 text-left">{error}</p>}

        <div className="text-left">
          <h3 className="text-[10px] font-mono text-white/30 uppercase tracking-widest mb-4">Recommended Topics</h3>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_TOPICS.map((t) => (
              <button
                key={t}
                onClick={() => handleStart(t)}
                disabled={loading}
                className="px-3 py-1.5 rounded-full border border-white/5 bg-white/5 text-brand-secondary/70 text-xs font-mono hover:bg-brand-primary/10 hover:border-brand-primary/30 hover:text-brand-primary transition-all"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mt-8 text-brand-primary/50 font-mono text-xs animate-pulse"
        >
          Architecting your custom study session...
        </motion.div>
      )}
    </motion.div>
  );
}

function StudyScreen({ data, onFinish }: { data: any; onFinish: (results: any) => void; key?: string }) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [phase, setPhase] = useState<"read" | "quiz" | "feedback">("read");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<any>(null);
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [showNotes, setShowNotes] = useState(false);
  const [results, setResults] = useState<any[]>([]);

  const section = data.sections[currentIdx];
  const progress = ((currentIdx + (phase === "feedback" ? 1 : 0)) / data.sections.length) * 100;

  const handleSubmit = async () => {
    if (!answer.trim()) return;
    setLoading(true);
    try {
      const res = await evaluateAnswer(section.question, section.answer, answer);
      setFeedback(res);
      setResults(prev => [...prev, { title: section.title, correct: res.correct }]);
      setPhase("feedback");
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 < data.sections.length) {
      setCurrentIdx(c => c + 1);
      setPhase("read");
      setAnswer("");
      setFeedback(null);
      setHint("");
      setShowNotes(false);
    } else {
      onFinish({ 
        topic: data.topic, 
        results, 
        notes, 
        total: data.sections.length, 
        score: results.filter(r => r.correct).length 
      });
    }
  };

  const requestHint = async () => {
    if (hint) return;
    setLoading(true);
    try {
      const h = await getQuickHint(section.question);
      setHint(h);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-6 max-w-3xl mx-auto flex flex-col pt-12 md:pt-20">
      <header className="flex justify-between items-end mb-8">
        <div>
          <span className="text-[10px] font-mono text-brand-primary/50 uppercase tracking-widest block mb-1">Deep Dive</span>
          <h2 className="font-serif text-3xl text-brand-secondary">{data.topic}</h2>
        </div>
        <div className="flex gap-4 items-center">
          <span className="font-mono text-sm text-brand-primary">
            {currentIdx + 1} <span className="text-white/20">/</span> {data.sections.length}
          </span>
          <button 
            onClick={() => setShowNotes(!showNotes)}
            className={`p-2 rounded-lg border transition-colors ${showNotes ? 'bg-brand-primary/20 border-brand-primary text-brand-primary' : 'bg-white/5 border-white/10 text-white/40 hover:text-white'}`}
          >
            <FileText className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="h-1 bg-white/5 rounded-full mb-12 overflow-hidden">
        <motion.div 
          className="h-full bg-brand-primary shadow-[0_0_10px_rgba(45,212,160,0.5)]"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${currentIdx}-${phase}`}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="flex-1"
        >
          <div className="bg-white/[0.03] border border-white/10 rounded-3xl p-8 md:p-12 shadow-inner">
            {phase === "read" && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 text-brand-primary/60 font-mono text-xs uppercase tracking-tighter">
                  <BookOpen className="w-4 h-4" />
                  Concept {currentIdx + 1}
                </div>
                <h3 className="text-2xl font-serif text-white">{section.title}</h3>
                <p className="text-brand-secondary/80 leading-relaxed text-lg font-light italic">
                  {section.content}
                </p>
                <div className="pt-6">
                  <button
                    onClick={() => setPhase("quiz")}
                    className="bg-white/10 border border-white/10 text-white font-mono py-4 px-8 rounded-2xl hover:bg-white/15 transition-all flex items-center gap-3"
                  >
                    Test Understanding <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {phase === "quiz" && (
              <div className="space-y-6">
                <div className="flex items-center gap-2 text-brand-accent/60 font-mono text-xs uppercase tracking-tighter">
                  <HelpCircle className="w-4 h-4" />
                  Active Recall
                </div>
                <h3 className="text-xl font-medium text-white">{section.question}</h3>
                
                <div className="relative group">
                  <textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Your explanation..."
                    className="w-full bg-white/5 border border-white/10 rounded-2xl p-6 min-h-[140px] focus:outline-none focus:border-brand-primary/40 transition-all font-mono text-sm placeholder:text-white/10"
                    autoFocus
                  />
                  {!hint && (
                    <button 
                      onClick={requestHint}
                      className="absolute bottom-4 right-4 text-[10px] font-mono text-white/20 hover:text-brand-accent uppercase tracking-widest flex items-center gap-1 transition-colors"
                    >
                      <Lightbulb className="w-3 h-3" /> Need a hint?
                    </button>
                  )}
                </div>

                {hint && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-brand-accent/10 border border-brand-accent/20 p-4 rounded-xl text-brand-accent text-sm font-mono flex gap-3 italic"
                  >
                    <Lightbulb className="w-4 h-4 flex-shrink-0" />
                    {hint}
                  </motion.div>
                )}

                <div className="flex gap-4">
                  <button
                    onClick={handleSubmit}
                    disabled={loading || !answer.trim()}
                    className="flex-1 bg-brand-primary text-brand-bg font-mono py-4 rounded-2xl font-bold hover:brightness-110 disabled:opacity-50 flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_-5px_rgba(45,212,160,0.3)]"
                  >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify Insight"}
                  </button>
                </div>
              </div>
            )}

            {phase === "feedback" && (
              <div className="space-y-6">
                <div className={`flex items-center gap-2 font-mono text-xs uppercase tracking-tighter ${feedback.correct ? 'text-brand-primary' : 'text-red-400'}`}>
                  {feedback.correct ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  Reviewing Result
                </div>
                
                <div className="space-y-4">
                  <div className={`p-6 rounded-2xl border ${feedback.correct ? 'bg-brand-primary/5 border-brand-primary/20' : 'bg-red-400/5 border-red-400/20'}`}>
                    <p className="text-white font-serif text-lg leading-snug mb-4">
                      {feedback.feedback}
                    </p>
                    <div className="text-[10px] font-mono text-white/20 uppercase mb-1">Expert Reference</div>
                    <p className="text-brand-secondary font-mono text-sm font-semibold">{section.answer}</p>
                  </div>
                </div>

                <button
                  onClick={handleNext}
                  className="w-full bg-white/10 text-white font-mono py-4 rounded-2xl hover:bg-white/20 transition-all flex items-center justify-center gap-2"
                >
                  {currentIdx + 1 < data.sections.length ? "Proceed Next" : "Final Synthesis"} <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {showNotes && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-6"
          >
            <div className="bg-brand-accent/5 border border-brand-accent/20 rounded-3xl p-6">
              <label className="text-[10px] font-mono text-brand-accent/60 uppercase tracking-widest mb-2 block">Personal Synthesis — Section {currentIdx + 1}</label>
              <textarea
                value={notes[currentIdx] || ""}
                onChange={(e) => setNotes(prev => ({ ...prev, [currentIdx]: e.target.value }))}
                placeholder="Connect this to what you already know..."
                className="w-full bg-transparent border-none focus:ring-0 text-brand-secondary font-mono text-sm min-h-[100px] resize-none"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ResultsScreen({ data, onRestart }: { data: any; onRestart: () => void; key?: string }) {
  const percentage = Math.round((data.score / data.total) * 100);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen p-6 max-w-2xl mx-auto flex flex-col justify-center text-center space-y-12"
    >
      <div className="space-y-4">
        <Trophy className="w-16 h-16 text-brand-accent mx-auto mb-6" />
        <h1 className="font-serif text-5xl text-brand-secondary">Session Mastered</h1>
        <p className="font-mono text-sm text-white/40 uppercase tracking-widest">{data.topic}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
        <div className="bg-white/5 border border-white/10 p-8 rounded-3xl flex flex-col justify-center">
          <div className="text-6xl font-serif text-brand-primary mb-2">{percentage}%</div>
          <div className="font-mono text-xs text-white/30 uppercase">Retention Accuracy</div>
          <p className="text-sm text-brand-secondary/60 mt-4 italic">
            "{percentage >= 80 ? 'Exceptional mastery of core concepts.' : 'Solid progress. Revisiting notes will solidify understanding.'}"
          </p>
        </div>

        <div className="bg-white/5 border border-white/10 p-8 rounded-3xl flex flex-col justify-between">
          <div className="space-y-3">
            {data.results.map((res: any, i: number) => (
              <div key={i} className="flex justify-between items-center text-xs font-mono">
                <span className="text-white/40 shrink-0">Section {i + 1}</span>
                <span className="h-px bg-white/5 flex-1 mx-3" />
                <span className={res.correct ? 'text-brand-primary' : 'text-red-400'}>
                  {res.correct ? 'Verified' : 'Review'}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[10px] font-mono text-white/20 mt-6 text-center uppercase tracking-widest">Performance Metrics</p>
        </div>
      </div>

      {Object.values(data.notes).some(v => !!v) && (
        <div className="bg-brand-accent/5 border border-brand-accent/20 p-8 rounded-3xl text-left">
          <h3 className="text-xs font-mono text-brand-accent uppercase tracking-widest mb-6 flex items-center gap-2">
            <FileText className="w-4 h-4" /> Synthesized Notes
          </h3>
          <div className="space-y-6">
            {Object.entries(data.notes).map(([idx, note]: [any, any]) => note && (
              <div key={idx} className="border-l border-brand-accent/20 pl-4">
                <span className="text-[10px] font-mono text-white/20 uppercase block mb-1">Module {parseInt(idx) + 1}</span>
                <p className="text-sm text-brand-secondary font-mono leading-relaxed">{note}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={onRestart}
        className="bg-brand-primary text-brand-bg font-mono py-5 rounded-2xl font-bold flex items-center justify-center gap-3 hover:brightness-110 shadow-[0_0_30px_rgba(45,212,160,0.2)]"
      >
        <RotateCcw className="w-5 h-5" /> Initiate New Module
      </button>
    </motion.div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<"topic" | "study" | "results">("topic");
  const [studyData, setStudyData] = useState<any>(null);
  const [finishData, setFinishData] = useState<any>(null);

  return (
    <div className="selection:bg-brand-primary selection:text-brand-bg min-h-screen">
      <Particles />
      
      <main className="relative z-10">
        <AnimatePresence mode="wait">
          {screen === "topic" && (
            <TopicScreen 
              key="topic"
              onStart={(data) => {
                setStudyData(data);
                setScreen("study");
              }} 
            />
          )}
          
          {screen === "study" && studyData && (
            <StudyScreen 
              key="study"
              data={studyData} 
              onFinish={(res) => {
                setFinishData(res);
                setScreen("results");
              }}
            />
          )}

          {screen === "results" && finishData && (
            <ResultsScreen 
              key="results"
              data={finishData} 
              onRestart={() => {
                setScreen("topic");
                setStudyData(null);
                setFinishData(null);
              }}
            />
          )}
        </AnimatePresence>
      </main>

      <footer className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
        <p className="font-mono text-[9px] text-white/10 uppercase tracking-[0.4em]">
          AI Powered Synthetic Learning Environment
        </p>
      </footer>
    </div>
  );
}
