import React, { useState, useEffect, useRef } from 'react';
import { Sun, Moon, Info, Play, RefreshCw, CheckCircle, ShieldCheck, Image as ImageIcon, Heading, Eye, AlertTriangle } from 'lucide-react';
import AuditCard from './components/AuditCard';
import InfoModal from './components/InfoModal';

function App() {
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  // Drag to scroll state
  const scrollContainerRef = useRef(null);
  const [isDown, setIsDown] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Initialize Dark Mode
  useEffect(() => {
    // Check localStorage first
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      setDarkMode(savedTheme === 'dark');
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
    }

    // Check connection
    checkConnection();
  }, []);

  // Sync Dark Mode
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Track active tab ID to ensure we only react to relevant events
  const activeTabIdRef = useRef(null);

  // Load results from storage for a given URL
  const loadResultsForTab = (tabId) => {
    chrome.tabs.get(tabId, (tab) => {
      if (chrome.runtime.lastError || !tab || !tab.url) return;
      const url = tab.url;
      chrome.storage.local.get([url], (result) => {
        // Ensure we are still on the same tab we requested (async race check)
        if (activeTabIdRef.current === tabId) {
          if (result[url]) {
            setResults(result[url]);
            setIsConnected(true);
          } else {
            setResults(null);
          }
          checkConnection();
        }
      });
    });
  };

  // Listen for Tab Navigation/Updates to reset or restore state
  useEffect(() => {
    // Initial load
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs.length > 0) {
        activeTabIdRef.current = tabs[0].id;
        loadResultsForTab(tabs[0].id);
      }
    });

    const handleTabChange = (activeInfo) => {
      activeTabIdRef.current = activeInfo.tabId;
      loadResultsForTab(activeInfo.tabId);
    };

    const handleTabUpdated = (tabId, changeInfo, tab) => {
      // Only react if the updated tab is the active one
      if (tabId !== activeTabIdRef.current) return;

      if (changeInfo.status === 'loading') {
        setResults(null);
        setIsConnected(true);
      }
      if (changeInfo.status === 'complete') {
        loadResultsForTab(tabId);
      }
    };

    chrome.tabs.onActivated.addListener(handleTabChange);
    chrome.tabs.onUpdated.addListener(handleTabUpdated);

    return () => {
      chrome.tabs.onActivated.removeListener(handleTabChange);
      chrome.tabs.onUpdated.removeListener(handleTabUpdated);
    };
  }, []);

  const toggleTheme = () => setDarkMode(!darkMode);

  // Drag handlers
  const onMouseDown = (e) => {
    setIsDown(true);
    setStartX(e.pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
    setIsDragging(false);
  };

  const onMouseUp = () => {
    setIsDown(false);
    // Determine click vs drag happens in onClick usually, but we can clear flag slightly later
    // to allow onClick to read the 'true' state if it happened immediately.
    setTimeout(() => setIsDragging(false), 50);
  };

  const onMouseLeave = () => {
    setIsDown(false);
    setIsDragging(false);
  };

  const onMouseMove = (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 2; // scroll-fast multiplier
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;

    // If moved significantly, mark as dragging
    if (Math.abs(walk) > 5) {
      setIsDragging(true);
    }
  };

  const handleTabClick = (id) => {
    if (isDragging) return;
    setActiveTab(id);
  };

  const checkConnection = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs.length === 0) return;
      chrome.tabs.sendMessage(tabs[0].id, { action: "PING" }, (res) => {
        if (chrome.runtime.lastError) {
          setIsConnected(false);
        } else {
          setIsConnected(true);
        }
      });
    });
  };

  const handleRefreshPage = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs.length === 0) return;
      chrome.tabs.reload(tabs[0].id, {}, () => {
        // Wait a bit then check connection again
        setTimeout(checkConnection, 1000);
      });
    });
  };

  const performAudit = () => {
    setLoading(true);
    setResults(null);
    setActiveTab('all'); // Reset tab on new audit

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs.length === 0) { setLoading(false); return; }
      const tab = tabs[0];
      const tabId = tab.id;
      const url = tab.url;

      chrome.tabs.sendMessage(tabId, { action: "ANALYZE" }, (response) => {
        setLoading(false);
        if (chrome.runtime.lastError) {
          console.error(chrome.runtime.lastError);
          setIsConnected(false);
          return;
        }
        if (response && response.results) {
          setResults(response.results);
          // Save to storage
          if (url) {
            chrome.storage.local.set({ [url]: response.results });
          }
        }
      });
    });
  };

  const handleHighlight = (selector) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs.length > 0) {
        chrome.tabs.sendMessage(tabs[0].id, { action: "HIGHLIGHT", selector });
      }
    });
  };

  const getFilteredResults = () => {
    if (!results) return [];
    if (activeTab === 'all') return results;
    return results.filter(r => r.category === activeTab);
  };

  const getTabCount = (cat) => {
    if (!results) return 0;
    return results.filter(r => r.category === cat).length;
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 bg-white/80 dark:bg-zinc-900/80 backdrop-blur border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 text-white p-1.5 rounded-lg shadow-sm">
            <ShieldCheck size={18} />
          </div>
          <h1 className="font-bold text-lg tracking-tight">A11y Auditor</h1>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="p-2 text-zinc-500 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg transition-colors"
            title={darkMode ? "Mode Clair" : "Mode Sombre"}
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="p-2 text-zinc-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
            title="Info"
          >
            <Info size={18} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-4 space-y-4">
        {!results && !loading && (
          <div className="flex flex-col items-center justify-center py-10 space-y-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="w-24 h-24 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mb-2 shadow-inner">
              <ShieldCheck size={48} />
            </div>

            {!isConnected ? (
              <div className="space-y-4 animate-in zoom-in duration-300">
                <div className="text-red-500 dark:text-red-400 font-medium bg-red-50 dark:bg-red-900/20 px-4 py-2 rounded-lg border border-red-200 dark:border-red-900">
                  Extension déconnectée
                </div>
                <button
                  onClick={handleRefreshPage}
                  className="flex items-center justify-center gap-2 w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 px-6 rounded-xl shadow-lg transition-all hover:scale-105 active:scale-95"
                >
                  <RefreshCw size={18} />
                  <span>Actualiser la page</span>
                </button>
                <p className="text-xs text-zinc-400">La page doit être rechargée pour activer l'extension.</p>
              </div>
            ) : (
              <>
                <div className="space-y-2 max-w-[250px]">
                  <h2 className="text-xl font-bold">Prêt à auditer ?</h2>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">Lancez l'analyse pour détecter les problèmes d'accessibilité.</p>
                </div>
                <button
                  onClick={performAudit}
                  className="group flex items-center justify-center gap-2 w-full max-w-[200px] bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl shadow-lg shadow-blue-600/20 hover:shadow-blue-600/30 transition-all hover:scale-105 active:scale-95"
                >
                  <Play size={18} className="fill-current" />
                  <span>Analyser la page</span>
                </button>
              </>
            )}
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-20 space-y-4 animate-pulse">
            <RefreshCw size={32} className="animate-spin text-blue-600" />
            <p className="text-sm font-medium text-zinc-500">Analyse en cours...</p>
          </div>
        )}

        {results && (
          <div className="space-y-4 animate-in fade-in duration-300">
            {/* Results Header */}
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg">Résultats</h2>
              <button
                onClick={performAudit}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
              >
                <RefreshCw size={12} /> Re-analyser
              </button>
            </div>

            {/* Tabs */}
            {results.length > 0 && (
              <div
                ref={scrollContainerRef}
                onMouseDown={onMouseDown}
                onMouseLeave={onMouseLeave}
                onMouseUp={onMouseUp}
                onMouseMove={onMouseMove}
                className="flex gap-1 overflow-x-auto pb-2 custom-scrollbar cursor-grab active:cursor-grabbing select-none"
              >
                {[
                  { id: 'all', label: 'Tout', icon: AlertTriangle },
                  { id: 'Image', label: 'Images', icon: ImageIcon },
                  { id: 'Structure', label: 'Structure', icon: Heading },
                  { id: 'Contrast', label: 'Contraste', icon: Eye }
                ].map(tab => {
                  const count = tab.id === 'all' ? results.length : getTabCount(tab.id);
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;

                  if (tab.id !== 'all' && count === 0) return null;
                  // Actually better UI: show all, disable or dim empty? Let's show all for clarity.

                  return (
                    <button
                      key={tab.id}
                      onClick={() => handleTabClick(tab.id)}
                      className={`
                                        flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap
                                        ${isActive
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
                          : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700'}
                                    `}
                    >
                      <Icon size={14} />
                      <span>{tab.label}</span>
                      <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? 'bg-blue-200 dark:bg-blue-800' : 'bg-zinc-100 dark:bg-zinc-700'}`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* List */}
            {getFilteredResults().length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center space-y-3 bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-xl">
                <CheckCircle size={48} className="text-green-500" />
                <div>
                  <p className="font-bold text-green-700 dark:text-green-400">Rien à signaler</p>
                  <p className="text-xs text-green-600 dark:text-green-500 mt-1">Aucune erreur dans cette catégorie.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 pb-10">
                {getFilteredResults().map((issue, i) => (
                  <AuditCard key={i} issue={issue} onHighlight={handleHighlight} />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {showModal && <InfoModal onClose={() => setShowModal(false)} />}
    </div>
  );
}

export default App;
