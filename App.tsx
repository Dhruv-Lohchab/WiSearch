import React, { useState, useEffect, useRef } from 'react';
import { Paper, SearchResponse, SearchState } from './types';
import { isDomainRelevant, simulateVectorSearch, validateDataset } from './utils/searchLogic';
import SearchBar from './components/SearchBar';
import PaperCard from './components/PaperCard';
import IntroAnimation from './components/IntroAnimation';
import AboutUs from './components/AboutUs';
import ArchitectureGuide from './components/ArchitectureGuide';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';

type ActiveView = 'search' | 'about' | 'architecture';

interface SearchTelemetry {
  source: SearchResponse['source'];
  latencyMs?: number;
  cached?: boolean;
}

const App: React.FC = () => {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return !sessionStorage.getItem('wisearch_intro_seen');
    }
    return true;
  });

  const [activeView, setActiveView] = useState<ActiveView>('search');
  const [searchState, setSearchState] = useState<SearchState>(SearchState.IDLE);
  const [results, setResults] = useState<Paper[]>([]);
  const [telemetry, setTelemetry] = useState<SearchTelemetry | null>(null);
  const [lastQuery, setLastQuery] = useState('');
  const [progress, setProgress] = useState(0);
  const [systemError, setSystemError] = useState<string | null>(null);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('wisearch_theme');
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    }
    return 'light';
  });

  const searchTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const resultTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeRequestIdRef = useRef(0);

  const clearPendingTimers = () => {
    if (searchTimerRef.current) {
      clearInterval(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    if (resultTimerRef.current) {
      clearTimeout(resultTimerRef.current);
      resultTimerRef.current = null;
    }
  };

  // Sync theme to HTML root and persist
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('wisearch_theme', theme);
  }, [theme]);

  // Clean timers and invalidate in-flight requests on unmount
  useEffect(() => {
    return () => {
      activeRequestIdRef.current += 1;
      clearPendingTimers();
    };
  }, []);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const runSystemInit = () => {
    try {
      const validation = validateDataset();
      if (!validation.isValid) {
        throw new Error(validation.error || "Dataset validation failed");
      }
      setSystemError(null);
    } catch (err: any) {
      setSystemError(err?.message || "Dataset validation failed");
    }
  };

  useEffect(() => {
    runSystemInit();
  }, []);

  const handleIntroComplete = () => {
    setShowIntro(false);
    sessionStorage.setItem('wisearch_intro_seen', 'true');
  };

  const handleClearSearch = () => {
    activeRequestIdRef.current += 1;
    clearPendingTimers();
    setSearchState(SearchState.IDLE);
    setResults([]);
    setTelemetry(null);
    setLastQuery('');
    setProgress(0);
  };

  const handleSearch = async (rawQuery: string) => {
    if (systemError) return;
    const query = rawQuery.trim();
    if (!query) {
      handleClearSearch();
      return;
    }

    const requestId = ++activeRequestIdRef.current;
    clearPendingTimers();

    setLastQuery(query);
    setSearchState(SearchState.SEARCHING);
    setResults([]);
    setTelemetry(null);
    setProgress(0);

    searchTimerRef.current = setInterval(() => {
      setProgress(prev => (prev >= 95 ? 95 : prev + Math.random() * 15));
    }, 80);

    if (!isDomainRelevant(query)) {
      clearPendingTimers();
      setProgress(100);
      resultTimerRef.current = setTimeout(() => {
        if (activeRequestIdRef.current !== requestId) return;
        setSearchState(SearchState.INVALID_QUERY);
      }, 300);
      return;
    }

    try {
      const response = await simulateVectorSearch(query);
      if (activeRequestIdRef.current !== requestId) return;

      clearPendingTimers();
      setProgress(100);
      resultTimerRef.current = setTimeout(() => {
        if (activeRequestIdRef.current !== requestId) return;
        setResults(response.papers);
        setTelemetry({
          source: response.source,
          latencyMs: response.latencyMs,
          cached: response.cached,
        });
        setSearchState(response.papers.length > 0 ? SearchState.RESULTS : SearchState.NO_RESULTS);
      }, 300);
    } catch (error) {
      if (activeRequestIdRef.current !== requestId) return;
      clearPendingTimers();
      setSearchState(SearchState.ERROR);
    }
  };

  if (systemError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-card p-10 rounded-3xl max-w-md text-center shadow-2xl border dark:border-red-900/30 border-red-500/30">
          <div className="w-12 h-12 dark:bg-red-900/20 bg-red-100 text-red-500 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
          </div>
          <h2 className="text-2xl font-bold dark:text-white text-zinc-900 mb-2">System Error</h2>
          <p className="dark:text-zinc-400 text-zinc-600 mb-6">{systemError}</p>
          <button
            type="button"
            onClick={runSystemInit}
            className="px-5 py-2.5 rounded-full bg-[#1C1917] dark:bg-[#F7F5F0] text-[#F7F5F0] dark:text-[#1C1917] text-sm font-medium hover:bg-[#9A3412] dark:hover:bg-[#D6D3D1] transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <AnimatePresence>
        {showIntro && (
          <IntroAnimation onComplete={handleIntroComplete} />
        )}
      </AnimatePresence>

      {!showIntro && (
        <motion.div 
          className="min-h-screen pb-32 transition-colors duration-300"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        >
          {/* Navbar */}
          <nav className="fixed w-full z-50 top-0 left-0 px-6 py-6 pointer-events-none">
            <div className="max-w-7xl mx-auto flex justify-between items-center pointer-events-auto">
              <button
                type="button"
                className="flex items-center gap-3 glass px-4 py-2 rounded-full cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                onClick={() => setActiveView('search')}
              >
                <span className="font-semibold dark:text-white text-zinc-900 tracking-tight text-sm">WiSearch</span>
              </button>
              
              <div className="flex gap-3 items-center">
                <button 
                  onClick={toggleTheme}
                  className="glass p-2 rounded-full text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                  aria-label="Toggle theme"
                >
                  {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView(activeView === 'architecture' ? 'search' : 'architecture')}
                  className={`glass px-4 py-2 rounded-full flex items-center gap-2 transition-colors text-sm font-medium ${
                    activeView === 'architecture'
                      ? 'bg-[#1C1917] text-[#F7F5F0] dark:bg-[#F7F5F0] dark:text-[#1C1917]'
                      : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  Architecture
                </button>
                <button 
                  type="button"
                  onClick={() => setActiveView(activeView === 'about' ? 'search' : 'about')}
                  className={`glass px-4 py-2 rounded-full flex items-center gap-2 transition-colors text-sm font-medium ${
                    activeView === 'about'
                      ? 'bg-[#1C1917] text-[#F7F5F0] dark:bg-[#F7F5F0] dark:text-[#1C1917]'
                      : 'text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  About Us
                </button>
              </div>
            </div>
          </nav>

          {/* Main Content */}
          <AnimatePresence mode="wait">
            {activeView === 'about' ? (
              <AboutUs key="about" onBack={() => setActiveView('search')} />
            ) : activeView === 'architecture' ? (
              <ArchitectureGuide key="architecture" onBack={() => setActiveView('search')} />
            ) : (
              <motion.main 
                key="search"
                className="max-w-5xl mx-auto px-6 relative pt-32"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5 }}
              >
                
                {/* Dynamic Hero Section */}
                <div className={`flex flex-col items-center justify-center transition-all duration-1000 ease-in-out ${searchState === SearchState.IDLE ? 'min-h-[60vh]' : 'min-h-[20vh] translate-y-0'}`}>
                  <div className={`text-center transition-all duration-700 ${searchState === SearchState.IDLE ? 'scale-100 opacity-100' : 'scale-90 opacity-0 hidden'}`}>
                    <h1 className="text-6xl md:text-8xl font-serif font-medium dark:text-stone-100 text-[#1C1917] mb-6 tracking-tight leading-none transition-colors duration-300">
                      Research <br/>
                      <span className="italic font-light text-[#9A3412] dark:text-[#D6D3D1]">
                        Reimagined.
                      </span>
                    </h1>
                    <p className="text-lg dark:text-stone-400 text-stone-600 max-w-lg mx-auto leading-relaxed mb-12 font-light tracking-wide transition-colors duration-300 uppercase text-sm">
                      Intelligent Semantic Search Engine
                    </p>
                  </div>

                  <div className={`w-full max-w-2xl transition-all duration-700 ease-out z-20 ${searchState === SearchState.IDLE ? 'transform translate-y-0' : 'transform -translate-y-12'}`}>
                    <SearchBar 
                      onSearch={handleSearch} 
                      onClear={handleClearSearch}
                      isSearching={searchState === SearchState.SEARCHING} 
                      progress={progress}
                      hasResults={
                        searchState === SearchState.RESULTS ||
                        searchState === SearchState.NO_RESULTS ||
                        searchState === SearchState.INVALID_QUERY ||
                        searchState === SearchState.ERROR
                      }
                    />
                  </div>
                </div>

                {/* Results Area */}
                <div className="relative min-h-[400px]">
                  {searchState === SearchState.INVALID_QUERY && (
                    <div className="text-center py-24 animate-fade-in">
                      <div className="w-16 h-16 dark:bg-orange-900/20 bg-orange-100 text-orange-500 rounded-full flex items-center justify-center mx-auto mb-6">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                      </div>
                      <h3 className="text-2xl font-medium dark:text-white text-zinc-900 mb-3">Irrelevant Query Detected</h3>
                      <p className="dark:text-zinc-400 text-zinc-600 max-w-lg mx-auto leading-relaxed">
                        It looks like your search isn't related to this dataset. Please enter queries related to 
                        <span className="font-medium text-orange-500 dark:text-orange-400 mx-1">AI, Machine Learning, BERT, NLP, Cloud Computing,</span> 
                        or other computer science concepts.
                      </p>
                    </div>
                  )}

                  {searchState === SearchState.ERROR && (
                    <div className="text-center py-24 animate-fade-in">
                      <div className="w-16 h-16 dark:bg-red-900/20 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z"></path></svg>
                      </div>
                      <h3 className="text-2xl font-medium dark:text-white text-zinc-900 mb-3">Search Failed</h3>
                      <p className="dark:text-zinc-400 text-zinc-600 max-w-lg mx-auto leading-relaxed mb-6">
                        Something went wrong while retrieving results. Please try your search again.
                      </p>
                      <button
                        type="button"
                        onClick={() => (lastQuery ? handleSearch(lastQuery) : handleClearSearch())}
                        className="px-5 py-2.5 rounded-full bg-[#1C1917] dark:bg-[#F7F5F0] text-[#F7F5F0] dark:text-[#1C1917] text-sm font-medium hover:bg-[#9A3412] dark:hover:bg-[#D6D3D1] transition-colors"
                      >
                        Try Again
                      </button>
                    </div>
                  )}

                  {searchState === SearchState.NO_RESULTS && (
                    <div className="text-center py-24 animate-fade-in">
                      <h3 className="text-xl font-medium dark:text-white text-zinc-900 mb-2">No matches found</h3>
                      <p className="dark:text-zinc-500 text-zinc-500">Try adjusting your terms or search for broader concepts.</p>
                    </div>
                  )}

                  {searchState === SearchState.RESULTS && (
                    <div className="animate-slide-up">
                      <div className="flex flex-wrap items-center justify-between gap-4 mb-8 px-2 transition-colors duration-300">
                        <div>
                           <h2 className="text-lg font-semibold dark:text-white text-zinc-900">Results</h2>
                           <p className="text-sm dark:text-zinc-400 text-zinc-500">
                             {telemetry?.source === 'semantic' ? 'Semantic FAISS match for' : 'Offline backup match for'} &ldquo;
                             <span className="text-[#9A3412] dark:text-orange-400">{lastQuery}</span>&rdquo;
                           </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {telemetry?.source === 'semantic' ? (
                            <span className="text-xs font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                              {telemetry.cached
                                ? 'FastAPI + FAISS • Cached'
                                : `FastAPI + FAISS • ${telemetry.latencyMs !== undefined ? `${telemetry.latencyMs} ms` : 'Live'}`}
                            </span>
                          ) : (
                            <span className="text-xs font-mono text-amber-700 dark:text-amber-300 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
                              Backend Offline • Browser Fallback
                            </span>
                          )}
                          <div className="text-xs font-mono dark:text-zinc-400 text-zinc-600 dark:bg-white/5 bg-black/5 px-3 py-1 rounded-full border dark:border-white/10 border-black/10">
                            {results.length} papers
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-20">
                        {results.map((paper, index) => (
                          <PaperCard key={paper.id} paper={paper} rank={index + 1} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.main>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </>
  );
};

export default App;
