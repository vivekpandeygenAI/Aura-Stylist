import { useState } from "react";
import { Upload, Camera, Sparkles, RefreshCcw, ChevronRight, ShoppingBag } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

interface Outfit {
  type: string;
  title: string;
  description: string;
  imagePrompt: string;
  imageUrl?: string;
}

interface StylistResponse {
  itemDescription: string;
  outfits: Outfit[];
}

export default function App() {
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState<StylistResponse | null>(null);
  const [generatingImages, setGeneratingImages] = useState<Record<string, boolean>>({});
  const [theme, setTheme] = useState<'minimal' | 'midnight' | 'editorial'>('minimal');

  const [error, setError] = useState<string | null>(null);

  const getThemeClass = () => {
    if (theme === 'midnight') return 'theme-midnight font-display';
    if (theme === 'editorial') return 'theme-editorial font-serif';
    return 'font-sans';
  };

  const themes = [
    { id: 'minimal', name: 'Minimal', color: 'bg-white' },
    { id: 'midnight', name: 'Midnight', color: 'bg-black' },
    { id: 'editorial', name: 'Editorial', color: 'bg-[#70635B]' },
  ] as const;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    processFile(file);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    processFile(file);
  };

  const processFile = (file: File | undefined) => {
    if (file) {
      setError(null);
      if (file.size > 5 * 1024 * 1024) {
        setError("Image is too large. Please use an image under 5MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        analyzeItem(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeItem = async (imageData: string) => {
    setIsAnalyzing(true);
    setResults(null);
    setError(null);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageData }),
      });
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      setResults(data);
      
      // Auto-generate images for each outfit
      data.outfits.forEach((outfit: Outfit) => {
        generateImage(outfit.type, outfit.imagePrompt);
      });
    } catch (err: any) {
      console.error("Failed to analyze item", err);
      setError(err.message?.includes("403") || err.message?.includes("API_KEY_INVALID") 
        ? "Access error. Please ensure you have a valid Gemini API key selected in Settings > Secrets." 
        : "Something went wrong while analyzing your item. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateImage = async (type: string, prompt: string) => {
    setGeneratingImages(prev => ({ ...prev, [type]: true }));
    try {
      const response = await fetch("/api/generate-outfit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await response.json();
      
      setResults(prev => {
        if (!prev) return null;
        return {
          ...prev,
          outfits: prev.outfits.map(o => o.type === type ? { ...o, imageUrl: data.imageUrl } : o)
        };
      });
    } catch (error) {
      console.error("Failed to generate image", error);
    } finally {
      setGeneratingImages(prev => ({ ...prev, [type]: false }));
    }
  };

  const reset = () => {
    setImage(null);
    setResults(null);
    setIsAnalyzing(false);
  };

  return (
    <div className={`min-h-screen bg-theme-bg text-theme-text transition-all duration-700 ${getThemeClass()}`}>
      {/* Header */}
      <nav className="sticky top-0 z-50 bg-theme-bg/80 backdrop-blur-md border-b border-theme-border px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-theme-text rounded-xl flex items-center justify-center shadow-lg transition-transform hover:scale-105">
              <Sparkles className="text-theme-bg w-6 h-6" />
            </div>
            <span className={`font-bold text-2xl tracking-tighter ${theme === 'editorial' ? 'font-serif italic' : ''}`}>
              Aura <span className="opacity-50 font-light">Stylist</span>
            </span>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-1.5 p-1 bg-theme-card border border-theme-border rounded-full shadow-inner">
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${
                    theme === t.id 
                    ? 'bg-theme-text text-theme-bg shadow-md scale-105' 
                    : 'text-theme-secondary hover:text-theme-text'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>

            {image && (
              <button 
                onClick={reset}
                className="text-sm font-semibold p-2 rounded-lg hover:bg-theme-card transition-all flex items-center gap-2 group"
                id="reset-btn"
              >
                <RefreshCcw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {!image ? (
            <motion.div 
              key="landing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center space-y-8 py-20"
              id="landing-container"
            >
              <div className="space-y-6 max-w-2xl mx-auto pb-12">
                <h1 className={`text-6xl md:text-8xl font-bold tracking-tight leading-[0.9] text-balance ${theme === 'editorial' ? 'font-serif' : ''}`}>
                  Personal styling, <span className="text-theme-secondary opacity-60">reimagined.</span>
                </h1>
                <p className="text-xl text-theme-secondary font-medium max-w-xl mx-auto leading-relaxed">
                  Upload a photo of any item. Our AI analyzes its soul and creates the perfect complete look.
                </p>
              </div>

              <div className="flex flex-col items-center justify-center pt-8">
                {error && (
                  <div className="mb-6 p-4 bg-red-500/10 text-red-500 rounded-2xl text-sm font-bold border border-red-500/20 max-w-lg w-full backdrop-blur-sm">
                    {error}
                  </div>
                )}
                <label 
                  htmlFor="upload-input"
                  onDragOver={onDragOver}
                  onDrop={onDrop}
                  className="group relative cursor-pointer w-full max-w-xl aspect-[16/10] border-3 border-dashed border-theme-border rounded-[2.5rem] flex flex-col items-center justify-center gap-6 hover:border-theme-text/30 hover:bg-theme-card transition-all duration-500 shadow-sm hover:shadow-2xl"
                  id="upload-label"
                >
                  <div className="w-20 h-20 bg-theme-bg shadow-xl border border-theme-border rounded-[1.5rem] flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                    <Upload className="w-10 h-10 text-theme-text" />
                  </div>
                  <div className="space-y-2">
                    <span className="block text-2xl font-bold tracking-tight">Drop your item here</span>
                    <span className="block text-sm text-theme-secondary uppercase tracking-widest font-bold opacity-60">JPG, PNG or WEBP (Max 5MB)</span>
                  </div>
                  <input 
                    type="file" 
                    id="upload-input" 
                    className="hidden" 
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                </label>
                
                <div className="mt-16 flex flex-wrap justify-center gap-12 opacity-30 grayscale hover:grayscale-0 hover:opacity-80 transition-all duration-700 pointer-events-none">
                  <div className="flex items-center gap-3"><ShoppingBag className="w-6 h-6" /> <span className="font-bold uppercase tracking-wider text-xs">Casual</span></div>
                  <div className="flex items-center gap-3"><Camera className="w-6 h-6" /> <span className="font-bold uppercase tracking-wider text-xs">Business</span></div>
                  <div className="flex items-center gap-3"><Sparkles className="w-6 h-6" /> <span className="font-bold uppercase tracking-wider text-xs">Night Out</span></div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-16"
              id="results-container"
            >
              {/* Analysis Header */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
                <div className="relative aspect-[4/5] bg-theme-card rounded-[3rem] overflow-hidden border border-theme-border shadow-2xl">
                  <img src={image} alt="Target Item" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  <div className="absolute top-8 left-8 px-5 py-2.5 bg-theme-bg/80 backdrop-blur-xl border border-theme-border rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-lg">
                    Focus Piece
                  </div>
                </div>
                <div className="space-y-8">
                  <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-theme-card text-theme-secondary border border-theme-border rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                    <div className={`w-2 h-2 rounded-full ${isAnalyzing ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`}></div>
                    {isAnalyzing ? "Processing Aesthetics..." : "Curated Analysis"}
                  </div>
                  <h2 className={`text-5xl md:text-6xl font-bold tracking-tighter leading-none ${theme === 'editorial' ? 'font-serif italic' : ''}`}>
                    {isAnalyzing ? "Tailoring your unique vision..." : results?.itemDescription || "A canvas for your style."}
                  </h2>
                  <p className="text-theme-secondary text-xl font-medium max-w-lg leading-relaxed opacity-80">
                    We've deconstructed the silhouette and chroma of your piece to build three distinct fashion pathways.
                  </p>
                </div>
              </div>

              {/* Outfits Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                {isAnalyzing ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="animate-pulse space-y-8">
                      <div className="aspect-[3/4.5] bg-theme-card rounded-[3rem] border border-theme-border"></div>
                      <div className="space-y-3 px-4">
                        <div className="h-8 w-3/4 bg-theme-card border border-theme-border rounded-xl"></div>
                        <div className="h-4 w-full bg-theme-card border border-theme-border rounded-lg"></div>
                        <div className="h-4 w-2/3 bg-theme-card border border-theme-border rounded-lg"></div>
                      </div>
                    </div>
                  ))
                ) : (
                  results?.outfits.map((outfit, index) => (
                    <motion.div 
                      key={outfit.type}
                      initial={{ opacity: 0, scale: 0.9, y: 30 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ 
                        type: "spring",
                        damping: 20,
                        stiffness: 100,
                        delay: index * 0.2 
                      }}
                      className="group flex flex-col space-y-8"
                      id={`outfit-${outfit.type.toLowerCase()}`}
                    >
                      <div className="relative aspect-[3/4.5] bg-theme-card rounded-[3rem] overflow-hidden border border-theme-border shadow-md group-hover:shadow-3xl transition-all duration-700 ring-1 ring-theme-text/0 group-hover:ring-theme-text/10">
                        {generatingImages[outfit.type] || !outfit.imageUrl ? (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-6 text-theme-secondary bg-gradient-to-br from-theme-bg to-theme-card">
                            <motion.div 
                              animate={{ 
                                rotate: 360,
                                scale: [1, 1.1, 1],
                              }}
                              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                            >
                              <Sparkles className="w-16 h-16 opacity-30 text-theme-text" />
                            </motion.div>
                            <div className="flex flex-col items-center gap-2">
                              <span className="text-[10px] font-black tracking-[0.3em] uppercase opacity-40">Creative Visioning</span>
                              <div className="w-24 h-1 bg-theme-text/10 rounded-full overflow-hidden">
                                <motion.div 
                                  className="h-full bg-theme-text"
                                  animate={{ x: [-100, 100] }}
                                  transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <img 
                              src={outfit.imageUrl} 
                              alt={outfit.title} 
                              className="w-full h-full object-cover transition-all duration-1000 group-hover:scale-110" 
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-theme-bg/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                          </>
                        )}
                        <div className="absolute top-8 right-8">
                          <div className="w-12 h-12 bg-theme-bg/90 backdrop-blur-md rounded-full border border-theme-border flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-500">
                             <ShoppingBag className="w-5 h-5 text-theme-text" />
                          </div>
                        </div>
                        <div className="absolute bottom-8 left-8 flex items-center gap-2">
                          <span className="px-4 py-2 bg-theme-text text-theme-bg text-[10px] font-black uppercase tracking-[0.2em] rounded-full shadow-2xl">
                            {outfit.type}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-4 px-6">
                        <div className="flex items-center justify-between">
                          <h3 className={`text-3xl font-bold tracking-tight group-hover:text-amber-500 transition-colors duration-300 ${theme === 'editorial' ? 'font-serif' : ''}`}>{outfit.title}</h3>
                          <div className="w-8 h-8 rounded-full border border-theme-border flex items-center justify-center opacity-0 group-hover:opacity-100 -translate-x-4 group-hover:translate-x-0 transition-all duration-500">
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        </div>
                        <p className="text-theme-secondary text-base font-medium leading-relaxed opacity-80">
                          {outfit.description}
                        </p>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="max-w-7xl mx-auto px-6 py-20 border-t border-theme-border text-theme-secondary text-sm flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="flex flex-col items-center md:items-start gap-4">
          <div className="flex items-center gap-2 grayscale brightness-200">
            <Sparkles className="w-5 h-5" />
            <span className="font-bold tracking-tighter">Aura Stylist</span>
          </div>
          <p className="opacity-50">© 2026 Aura Stylist. Curated by Gemini AI.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-10 font-bold uppercase tracking-[0.2em] text-[10px]">
          <a href="#" className="hover:text-theme-text transition-colors">Methodology</a>
          <a href="#" className="hover:text-theme-text transition-colors">Style Labs</a>
          <a href="#" className="hover:text-theme-text transition-colors">Identity</a>
        </div>
      </footer>
    </div>
  );
}
