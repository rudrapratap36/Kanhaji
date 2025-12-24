
import React, { useState, useEffect, useRef } from 'react';
import { 
  Layout, Type, Image as ImageIcon, Square, Video as VideoIcon, 
  Download, Trash2, Sparkles, X, Loader2, FileText, PenTool, 
  LayoutTemplate, ChevronRight, ChevronLeft, Upload, 
  Sliders, Box, Zap, Star, Twitter, Linkedin, Rocket,
  Volume2, VolumeX, Bold, Italic, AlignLeft, AlignCenter, AlignRight,
  Eraser, Smartphone, Search, Palette, Filter, Scissors,
  Mail, Globe, MapPin, ChevronDown, Shield, CheckCircle, Globe2,
  Lock, Key, Layers, Palette as PaletteIcon, FilePlus, Settings,
  Play, Pause, SkipBack, SkipForward, Split, Music, Type as TypeIcon,
  Languages, Sun, Contrast, Droplets, Grid
} from 'lucide-react';
import { EditorMode, User } from './types';
import * as Gemini from './lib/gemini';

// --- LOGO COMPONENT ---
const Logo = ({ className = "" }: { className?: string }) => (
  <div className={`flex flex-col items-center group select-none ${className}`}>
    <div className="relative flex items-center justify-center pt-2">
      <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-16 pointer-events-none">
        <svg viewBox="0 0 100 120" className="w-full h-full drop-shadow-md">
          <path d="M50 110 C20 80 10 40 50 10 C90 40 80 80 50 110" fill="#d4af37" />
          <path d="M50 90 C35 70 30 50 50 30 C70 50 65 70 50 90" fill="#005a7d" />
          <circle cx="50" cy="60" r="8" fill="#001b3a" />
        </svg>
      </div>
      <div className="relative z-10 flex items-baseline gap-0.5 pt-4">
        <span className="text-3xl font-extrabold tracking-tighter text-[#005a7d]">Kanha</span>
        <span className="text-3xl font-extrabold tracking-tighter text-[#d4af37]">Pixa</span>
      </div>
    </div>
    <div className="w-full max-w-[180px] h-2 bg-gradient-to-r from-[#d4af37] via-[#f7e4a1] to-[#d4af37] rounded-full mt-1 relative overflow-hidden flex items-center justify-around px-4">
      {[1,2,3,4,5,6].map(i => <div key={i} className="w-1.5 h-1.5 bg-[#001b3a] rounded-full" />)}
      <div className="absolute -left-1 bottom-0 w-3 h-6 border-l-2 border-b-2 border-[#d4af37] rounded-bl-lg" />
    </div>
    <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-[#001b3a]/60 mt-2">Your thinking our creation</span>
  </div>
);

// --- CANVAS CONFIGS ---
interface CanvasConfig { ratio: string; width: number; height: number; label: string; dpi?: number; orientation: 'portrait' | 'landscape'; }
const SIZE_PRESETS: CanvasConfig[] = [
  { label: 'Insta Square', width: 1080, height: 1080, ratio: '1:1', orientation: 'landscape' },
  { label: 'Insta Portrait', width: 1080, height: 1350, ratio: '4:5', orientation: 'portrait' },
  { label: 'Story / Reel', width: 1080, height: 1920, ratio: '9:16', orientation: 'portrait' },
  { label: 'YouTube / Landscape', width: 1920, height: 1080, ratio: '16:9', orientation: 'landscape' },
  { label: 'A4 Print (300DPI)', width: 2480, height: 3508, ratio: '2:3', orientation: 'portrait' },
];

const FONT_FAMILIES = ['Plus Jakarta Sans', 'Inter', 'Playfair Display', 'Montserrat', 'Roboto Mono', 'Dancing Script', 'Pacifico', 'Playwrite GB S'];
const ELEMENT_LIB = [
  { name: 'Star', icon: <Star size={24}/> }, { name: 'Zap', icon: <Zap size={24}/> },
  { name: 'Mail', icon: <Mail size={24}/> }, { name: 'Globe', icon: <Globe size={24}/> },
  { name: 'Location', icon: <MapPin size={24}/> }
];

interface VideoClip { id: string; url: string; start: number; end: number; totalDuration: number; order: number; }

// --- MAIN APP ---
const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<'landing' | 'auth' | 'dashboard' | 'setup' | 'editor'>('landing');
  const [mode, setMode] = useState<EditorMode>('poster');
  const [isLoading, setIsLoading] = useState(false);
  const [canvasConfig, setCanvasConfig] = useState<CanvasConfig | null>(null);
  
  // Media States
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [pdfPages, setPdfPages] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [clips, setClips] = useState<VideoClip[]>([]);
  const [currentClipIndex, setCurrentClipIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioTrack, setAudioTrack] = useState<string | null>(null);
  const [videoFilters, setVideoFilters] = useState({ brightness: 100, contrast: 100, saturation: 100 });
  
  // UI States
  const [leftOpen, setLeftOpen] = useState(window.innerWidth >= 1280);
  const [rightOpen, setRightOpen] = useState(window.innerWidth >= 1440);
  const [mobilePanel, setMobilePanel] = useState<'none' | 'studio' | 'magic' | 'layers'>('none');
  const [activeObject, setActiveObject] = useState<any>(null);

  // Auth Inputs
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [authError, setAuthError] = useState('');

  // Setup Inputs
  const [customW, setCustomW] = useState(1080);
  const [customH, setCustomH] = useState(1080);
  const [customDPI, setCustomDPI] = useState(72);
  const [customOrientation, setCustomOrientation] = useState<'portrait' | 'landscape'>('landscape');

  // Refs
  const fabricCanvases = useRef<any[]>([]);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const u = localStorage.getItem('user');
    if (u) setUser(JSON.parse(u));
  }, []);

  // Sync Video
  useEffect(() => {
    if (mode === 'video' && videoRef.current) {
      if (isPlaying) videoRef.current.play();
      else videoRef.current.pause();
    }
  }, [isPlaying, mode]);

  const onVideoTimeUpdate = () => {
    if (videoRef.current) {
      const currentClip = clips[currentClipIndex];
      if (currentClip && videoRef.current.currentTime >= currentClip.end) {
        if (currentClipIndex < clips.length - 1) handleClipChange(currentClipIndex + 1);
        else videoRef.current.currentTime = currentClip.start;
      }
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleClipChange = (index: number) => {
    setCurrentClipIndex(index);
    if (videoRef.current) {
      videoRef.current.src = clips[index].url;
      videoRef.current.currentTime = clips[index].start;
      if (isPlaying) videoRef.current.play();
    }
  };

  // PDF Engine
  const loadPdf = async (url: string) => {
    try {
      setIsLoading(true);
      const pdfjs = (window as any).pdfjsLib;
      pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const loadingTask = pdfjs.getDocument(url);
      const pdf = await loadingTask.promise;
      const pages: string[] = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        await page.render({ canvasContext: context, viewport: viewport }).promise;
        pages.push(canvas.toDataURL());
      }
      setPdfPages(pages);
      setMode('pdf');
      setCanvasConfig({ label: 'PDF Document', width: 794, height: 1123, ratio: 'A4', orientation: 'portrait' });
      setView('editor');
    } catch (e) { alert("Error parsing PDF."); }
    finally { setIsLoading(false); }
  };

  // Fabric.js Setup
  useEffect(() => {
    if (view !== 'editor' || !canvasConfig) return;
    const container = canvasContainerRef.current;
    if (!container) return;

    fabricCanvases.current.forEach(c => c.dispose());
    fabricCanvases.current = [];
    container.innerHTML = '';

    const createFabricCanvas = (el: HTMLCanvasElement, bgData?: string) => {
      const isMedia = mode === 'video' || mode === 'pdf';
      const fCanvas = new (window as any).fabric.Canvas(el, {
        width: canvasConfig.width,
        height: canvasConfig.height,
        backgroundColor: isMedia ? 'transparent' : '#ffffff',
        preserveObjectStacking: true
      });
      if (bgData) {
        (window as any).fabric.Image.fromURL(bgData, (img: any) => {
          img.set({ selectable: false, evented: false });
          img.scaleToWidth(canvasConfig.width);
          fCanvas.add(img);
          fCanvas.sendToBack(img);
          fCanvas.renderAll();
        });
      }
      fCanvas.on('selection:created', (e: any) => setActiveObject(e.selected[0]));
      fCanvas.on('selection:updated', (e: any) => setActiveObject(e.selected[0]));
      fCanvas.on('selection:cleared', () => setActiveObject(null));
      return fCanvas;
    };

    if (mode === 'pdf' && pdfPages.length > 0) {
      pdfPages.forEach((data) => {
        const wrap = document.createElement('div');
        wrap.className = "pdf-page-wrapper bg-white shadow-2xl mb-12 relative rounded-sm mx-auto overflow-hidden";
        wrap.style.width = `${canvasConfig.width}px`;
        wrap.style.height = `${canvasConfig.height}px`;
        const cEl = document.createElement('canvas');
        wrap.appendChild(cEl);
        container.appendChild(wrap);
        fabricCanvases.current.push(createFabricCanvas(cEl, data));
      });
    } else {
      const isMedia = mode === 'video' || (mode === 'pdf' && pdfPages.length === 0);
      const wrap = document.createElement('div');
      wrap.className = `editor-canvas-wrapper ${isMedia ? 'bg-transparent' : 'bg-white shadow-2xl'} relative rounded-md mx-auto overflow-hidden`;
      wrap.style.width = `${canvasConfig.width}px`;
      wrap.style.height = `${canvasConfig.height}px`;
      const cEl = document.createElement('canvas');
      wrap.appendChild(cEl);
      container.appendChild(wrap);
      fabricCanvases.current.push(createFabricCanvas(cEl));
    }

    const resizeWorkspace = () => {
      const parent = container.parentElement;
      if (!parent) return;
      const scale = Math.min((parent.clientWidth - 100) / canvasConfig.width, (parent.clientHeight - 100) / canvasConfig.height);
      container.style.transform = `scale(${Math.min(scale, 1)})`;
      container.style.transformOrigin = 'center top';
    };
    window.addEventListener('resize', resizeWorkspace);
    resizeWorkspace();
    return () => window.removeEventListener('resize', resizeWorkspace);
  }, [view, canvasConfig, pdfPages, mode]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginEmail === 'user_1@kanhapixa.com' && loginPass === 'password') {
      const u: User = { id: 1, name: 'Creative User 1', email: loginEmail, role: 'user', plan_id: 2 };
      setUser(u);
      localStorage.setItem('user', JSON.stringify(u));
      setView('dashboard');
    } else { setAuthError('Access denied. Check credentials.'); }
  };

  const handleAI = async (p: string) => {
    if (!p) return;
    try {
      setIsLoading(true);
      if (mode === 'video') {
        if (!(await (window as any).aistudio.hasSelectedApiKey())) {
          await (window as any).aistudio.openSelectKey();
        }
        const validRatio = (canvasConfig?.ratio === '9:16') ? '9:16' : '16:9';
        const url = await Gemini.generateVideo(p, validRatio as any);
        const newClip: VideoClip = { id: Math.random().toString(), url, start: 0, end: 5, totalDuration: 5, order: clips.length };
        setClips([...clips, newClip]);
        setVideoUrl(url);
      } else {
        const url = await Gemini.generateImage(p);
        (window as any).fabric.Image.fromURL(url, (img: any) => {
          const c = fabricCanvases.current[0];
          if (c) { img.scaleToWidth(c.width * 0.5); c.add(img); c.centerObject(img); c.renderAll(); }
        });
      }
    } catch (e: any) { alert(e.message); }
    finally { setIsLoading(false); }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (file.type === 'application/pdf') loadPdf(dataUrl);
      else if (file.type.startsWith('video/')) {
        const newClip: VideoClip = { id: Math.random().toString(), url: dataUrl, start: 0, end: 10, totalDuration: 10, order: clips.length };
        setClips([...clips, newClip]);
        if (clips.length === 0) setVideoUrl(dataUrl);
      } else {
        (window as any).fabric.Image.fromURL(dataUrl, (img: any) => {
          const c = fabricCanvases.current[0];
          if (c) { img.scaleToWidth(c.width * 0.5); c.add(img); c.centerObject(img); c.renderAll(); }
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleMusicUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => setAudioTrack(event.target?.result as string);
    reader.readAsDataURL(file);
  };

  const applyFilter = (filterType: string) => {
    if (!activeObject || !activeObject.isType('image')) return;
    const filters = (window as any).fabric.Image.filters;
    let filterObj;
    switch(filterType) {
      case 'Grayscale': filterObj = new filters.Grayscale(); break;
      case 'Sepia': filterObj = new filters.Sepia(); break;
      case 'Invert': filterObj = new filters.Invert(); break;
      case 'Brownie': filterObj = new filters.Brownie(); break;
      default: activeObject.filters = []; break;
    }
    if (filterObj) activeObject.filters.push(filterObj);
    activeObject.applyFilters();
    fabricCanvases.current.forEach(c => c.renderAll());
  };

  const showGlobalUI = view === 'landing' || view === 'dashboard' || view === 'auth' || view === 'setup';

  return (
    <div className={`flex flex-col min-h-screen ${view === 'editor' ? 'is-editor h-screen overflow-hidden' : 'is-landing'}`}>
      
      {showGlobalUI && <Nav user={user} setView={setView} setUser={setUser} />}

      {view === 'landing' && (
        <div className="flex-1 pt-24">
          <section className="pt-32 pb-24 px-6 lg:px-16 text-center bg-[#f8fafc] relative overflow-hidden">
            <div className="max-w-6xl mx-auto relative z-10">
              <div className="inline-flex items-center gap-3 px-6 py-2.5 bg-[#001b3a] text-[#ffcc00] rounded-full text-[10px] font-black uppercase tracking-[0.3em] mb-12 shadow-2xl animate-pulse">
                <Zap size={14} className="fill-[#ffcc00]"/> Intelligent Canvas v3.2
              </div>
              <h1 className="text-6xl md:text-9xl font-black text-[#001b3a] leading-[0.85] tracking-tighter mb-10 uppercase">Craft with <br/><span className="text-gray-300">Absolute</span> Flow.</h1>
              <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-16 font-medium leading-relaxed">The unified creative engine for visionaries. Manifest pixels, cinematic motion, and structured documents seamlessly.</p>
              <button onClick={() => setView('auth')} className="px-12 py-6 bg-[#001b3a] text-white rounded-3xl text-xl font-black uppercase tracking-widest hover:scale-105 transition-all shadow-2xl">Enter Studio</button>
            </div>
          </section>
          <section className="py-32 px-6 lg:px-16 grid grid-cols-1 md:grid-cols-3 gap-12 max-w-7xl mx-auto">
             <FeatureItem icon={<LayoutTemplate size={32}/>} title="Poster Studio" desc="Professional layout tools with AI manifest integration." />
             <FeatureItem icon={<VideoIcon size={32}/>} title="Motion Studio" desc="Cinematic video editing with timeline controls." />
             <FeatureItem icon={<FileText size={32}/>} title="PDF Hub" desc="Enterprise-grade document editing and multi-page exports." />
          </section>
        </div>
      )}

      {view === 'auth' && (
        <div className="flex-1 flex items-center justify-center bg-[#001b3a] p-6">
          <div className="bg-white w-full max-w-md rounded-[4rem] p-12 shadow-3xl text-center">
            <Logo className="mb-12" />
            <h2 className="text-3xl font-black text-[#001b3a] mb-8 uppercase tracking-tighter">Enter Base</h2>
            <form onSubmit={handleLogin} className="space-y-6">
              <input type="email" placeholder="user_1@kanhapixa.com" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} className="w-full p-5 bg-gray-50 border border-gray-100 rounded-2xl font-bold outline-none focus:border-[#001b3a]" required />
              <input type="password" placeholder="password" value={loginPass} onChange={e => setLoginPass(e.target.value)} className="w-full p-5 bg-gray-50 border border-gray-100 rounded-2xl font-bold outline-none focus:border-[#001b3a]" required />
              {authError && <p className="text-red-500 text-[10px] font-black uppercase tracking-widest">{authError}</p>}
              <button type="submit" className="w-full py-5 bg-[#001b3a] text-white rounded-2xl font-black uppercase shadow-xl hover:scale-105 transition-all">Launch Engine</button>
            </form>
          </div>
        </div>
      )}

      {view === 'dashboard' && (
        <div className="flex-1 pt-40 px-6 lg:px-24 pb-40">
          <h1 className="text-5xl font-black text-[#001b3a] uppercase tracking-tighter mb-20">Creative Base</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
             <StudioCard icon={<LayoutTemplate size={40}/>} title="Poster Studio" onClick={() => { setMode('poster'); setView('setup'); }} color="bg-purple-600" />
             <StudioCard icon={<ImageIcon size={40}/>} title="Pixel Lab" onClick={() => { setMode('image'); setView('setup'); }} color="bg-green-600" />
             <StudioCard icon={<VideoIcon size={40}/>} title="Motion Studio" onClick={async () => { 
                if (!(await (window as any).aistudio.hasSelectedApiKey())) {
                  await (window as any).aistudio.openSelectKey();
                }
                setMode('video'); setView('setup'); 
             }} color="bg-[#001b3a]" />
             <StudioCard icon={<PenTool size={40}/>} title="Logo Vector" onClick={() => { setMode('logo'); setView('setup'); }} color="bg-[#005a7d]" />
             <StudioCard icon={<FileText size={40}/>} title="PDF Hub" onClick={() => { setMode('pdf'); setView('setup'); }} color="bg-[#d4af37]" />
             <button onClick={() => { setUser(null); localStorage.removeItem('user'); setView('landing'); }} className="bg-gray-50 p-12 rounded-[4.5rem] border border-dashed flex flex-col items-center justify-center gap-4 text-gray-400 font-black uppercase text-xs hover:bg-red-50 hover:text-red-500 transition-all">
                <Rocket size={32} /> Exit Studio
             </button>
          </div>
        </div>
      )}

      {view === 'setup' && (
        <div className="flex-1 flex items-center justify-center bg-[#001b3a] p-6">
           <div className="bg-white w-full max-w-3xl rounded-[3rem] p-12 shadow-3xl">
              <h2 className="text-3xl font-black text-[#001b3a] uppercase mb-12">Dimensions Setup</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 {SIZE_PRESETS.map((p, i) => (
                    <button key={i} onClick={() => { setCanvasConfig(p); setView('editor'); }} className="flex items-center justify-between p-6 bg-gray-50 rounded-3xl border-2 border-transparent hover:border-[#001b3a] transition-all">
                       <div className="text-left">
                          <p className="font-black text-[#001b3a] text-sm uppercase">{p.label}</p>
                          <p className="text-[10px] font-bold text-gray-400 uppercase">{p.width}x{p.height}</p>
                       </div>
                       <ChevronRight size={20}/>
                    </button>
                 ))}
                 <div className="p-8 bg-gray-50 rounded-3xl border-2 border-dashed flex flex-col gap-6">
                    <p className="text-[10px] font-black uppercase opacity-40 text-center">Custom Master</p>
                    <div className="grid grid-cols-2 gap-4">
                       <input type="number" value={customW} onChange={e => setCustomW(parseInt(e.target.value))} className="w-full p-4 bg-white rounded-xl font-bold text-xs" placeholder="Width" />
                       <input type="number" value={customH} onChange={e => setCustomH(parseInt(e.target.value))} className="w-full p-4 bg-white rounded-xl font-bold text-xs" placeholder="Height" />
                    </div>
                    <button onClick={() => { setCanvasConfig({ label: 'Custom', width: customW, height: customH, ratio: 'custom', orientation: customOrientation }); setView('editor'); }} className="w-full py-4 bg-[#001b3a] text-white rounded-xl text-[10px] font-black uppercase shadow-xl">Launch Master</button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {view === 'editor' && (
        <div className="flex flex-col h-screen bg-[#f1f5f9] overflow-hidden">
           <header className="h-16 bg-white border-b border-gray-100 px-6 flex items-center justify-between z-[2000] no-print shadow-sm">
              <div className="flex items-center gap-6">
                 <button onClick={() => setView('dashboard')} className="p-2 hover:bg-gray-100 rounded-xl transition-all"><ChevronLeft size={24}/></button>
                 <span className="font-black text-[#001b3a] text-[10px] uppercase tracking-widest">{mode} Engine Master</span>
              </div>
              <button onClick={() => {
                if (mode === 'pdf') window.print();
                else {
                  const c = fabricCanvases.current[0];
                  const dataURL = c.toDataURL({ format: 'png', multiplier: 2 });
                  const link = document.createElement('a');
                  link.download = `kanha_${mode}_${Date.now()}.png`;
                  link.href = dataURL; link.click();
                }
              }} className="px-10 py-2.5 bg-[#001b3a] text-white rounded-xl font-black text-[10px] uppercase shadow-xl hover:scale-105 transition-all">Export Design</button>
           </header>

           <div className="flex-1 flex overflow-hidden relative">
              <button onClick={() => setLeftOpen(!leftOpen)} className="hidden lg:flex fixed left-0 top-1/2 -translate-y-1/2 z-[2500] w-10 h-24 bg-[#001b3a] text-[#ffcc00] rounded-r-2xl items-center justify-center shadow-xl border border-white/10 hover:scale-110 transition-all">
                {leftOpen ? <ChevronLeft size={20}/> : <ChevronRight size={20}/>}
              </button>
              <button onClick={() => setRightOpen(!rightOpen)} className="hidden lg:flex fixed right-0 top-1/2 -translate-y-1/2 z-[2500] w-10 h-24 bg-[#001b3a] text-[#ffcc00] rounded-l-2xl items-center justify-center shadow-xl border border-white/10 hover:scale-110 transition-all">
                {rightOpen ? <ChevronRight size={20}/> : <ChevronLeft size={20}/>}
              </button>

              <aside className={`h-full bg-white border-r border-gray-100 z-[1000] no-print sidebar-anim sidebar-container ${leftOpen ? 'w-[320px]' : 'w-0'}`}>
                 <div className="sidebar-content custom-scrollbar p-8 space-y-10 min-w-[320px]">
                    <div className="space-y-4">
                       <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2"><Sparkles size={12}/> AI Manifest</h3>
                       <textarea id="ai-p" placeholder="Describe manifestation..." className="w-full h-32 bg-gray-50 border rounded-2xl p-4 text-xs font-bold outline-none" />
                       <button onClick={() => handleAI((document.getElementById('ai-p') as any).value)} className="w-full py-4 bg-[#001b3a] text-[#ffcc00] rounded-2xl font-black text-[10px] uppercase shadow-lg">Manifest</button>
                    </div>
                    <div className="space-y-4">
                       <p className="text-[9px] font-black uppercase text-gray-400 ml-2">Studio Master</p>
                       <ToolBtn icon={<TypeIcon size={20}/>} label="Add Headline" onClick={() => {
                          fabricCanvases.current[0].add(new (window as any).fabric.IText('New Headline', { left: 100, top: 100, fontSize: 80, fill: '#001b3a', fontFamily: 'Plus Jakarta Sans', fontWeight: '800' }));
                       }} />
                       <ToolBtn icon={<Square size={20}/>} label="Rectangle" onClick={() => {
                          fabricCanvases.current[0].add(new (window as any).fabric.Rect({ left: 150, top: 150, fill: '#d4af37', width: 400, height: 300, rx: 20, ry: 20 }));
                       }} />
                       <ToolBtn icon={<Upload size={20}/>} label="Import File" onClick={() => fileInputRef.current?.click()} />
                       {mode === 'video' && <ToolBtn icon={<Music size={20}/>} label="Audio Track" onClick={() => audioInputRef.current?.click()} />}
                    </div>
                 </div>
              </aside>

              <main className="flex-1 relative flex flex-col items-center bg-[#f1f5f9] editor-grid-bg overflow-auto custom-scrollbar p-12 lg:p-24">
                 <div ref={canvasContainerRef} className="relative z-10 transition-transform duration-300 origin-top"></div>
                 {mode === 'video' && videoUrl && (
                    <div className="absolute inset-0 z-0 pointer-events-none flex items-center justify-center p-12 overflow-hidden">
                       <div style={{ 
                          width: `${canvasConfig?.width}px`, 
                          height: `${canvasConfig?.height}px`,
                          transform: canvasContainerRef.current?.style.transform,
                          filter: `brightness(${videoFilters.brightness}%) contrast(${videoFilters.contrast}%) saturate(${videoFilters.saturation}%)`
                       }} className="bg-black rounded-lg shadow-2xl overflow-hidden relative">
                          <video ref={videoRef} src={clips[currentClipIndex]?.url} muted={isMuted} onTimeUpdate={onVideoTimeUpdate} playsInline className="w-full h-full object-contain" />
                       </div>
                    </div>
                 )}

                 {mode === 'video' && clips.length > 0 && (
                   <div className="w-full max-w-4xl bg-white/90 backdrop-blur-md border border-gray-100 p-6 rounded-[2.5rem] shadow-2xl mt-8 animate-slide-up no-print flex flex-col gap-4 sticky bottom-0 z-[2000]">
                      <div className="flex items-center justify-between">
                         <div className="flex items-center gap-4">
                            <button onClick={() => setIsPlaying(!isPlaying)} className="p-3 bg-[#001b3a] text-white rounded-full transition-all active:scale-90">{isPlaying ? <Pause size={20}/> : <Play size={20}/>}</button>
                            <button onClick={() => {
                               const currentClip = clips[currentClipIndex];
                               if (!videoRef.current) return;
                               const splitTime = videoRef.current.currentTime;
                               const c1 = { ...currentClip, end: splitTime };
                               const c2 = { ...currentClip, id: Math.random().toString(), start: splitTime, order: currentClip.order + 1 };
                               const newClips = [...clips];
                               newClips.splice(currentClipIndex, 1, c1, c2);
                               setClips(newClips);
                            }} className="p-3 bg-gray-100 text-[#001b3a] rounded-full hover:bg-gray-200 transition-all"><Split size={20}/></button>
                            <span className="text-[10px] font-black uppercase text-[#001b3a] ml-4">{currentTime.toFixed(1)}s / {clips.reduce((a,c) => a+(c.end-c.start), 0).toFixed(1)}s</span>
                         </div>
                         <div className="flex items-center gap-2 overflow-x-auto max-w-[400px] no-scrollbar">
                           {clips.map((c, i) => (
                             <button key={c.id} onClick={() => handleClipChange(i)} className={`px-4 py-2 rounded-lg text-[8px] font-black uppercase transition-all whitespace-nowrap ${currentClipIndex === i ? 'bg-[#001b3a] text-white' : 'bg-gray-100 text-gray-400'}`}>Clip {i+1}</button>
                           ))}
                         </div>
                      </div>
                      <div className="h-20 bg-gray-50 rounded-2xl relative border border-gray-100 p-2 flex gap-1">
                         {clips.map((c, i) => (
                           <div key={c.id} className={`h-full rounded-lg relative cursor-pointer group flex-1 ${currentClipIndex === i ? 'bg-[#005a7d] ring-2 ring-[#001b3a]' : 'bg-gray-200'}`} style={{ flex: c.end - c.start }}>
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100"><button onClick={(e) => { e.stopPropagation(); setClips(clips.filter(cl => cl.id !== c.id)); }} className="p-1 bg-red-500 text-white rounded"><Trash2 size={12}/></button></div>
                           </div>
                         ))}
                      </div>
                   </div>
                 )}

                 {isLoading && (
                   <div className="absolute inset-0 bg-white/70 backdrop-blur-2xl z-[3000] flex flex-col items-center justify-center no-print">
                      <Loader2 className="animate-spin text-[#001b3a] mb-6" size={56} />
                      <p className="font-black text-[#001b3a] uppercase text-xs tracking-widest">Processing...</p>
                   </div>
                 )}
              </main>

              <aside className={`h-full bg-white border-l border-gray-100 z-[1000] no-print sidebar-anim sidebar-container ${rightOpen ? 'w-[320px]' : 'w-0'}`}>
                 <div className="sidebar-content custom-scrollbar p-8 space-y-10 min-w-[320px]">
                    <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-10 pb-4 border-b">Node Properties</h3>
                    
                    {activeObject?.isType('i-text') && (
                      <div className="space-y-8 animate-slide-up">
                        <p className="text-[10px] font-black uppercase text-[#001b3a] tracking-widest">Typography Hub</p>
                        <select onChange={(e) => { activeObject.set('fontFamily', e.target.value); fabricCanvases.current.forEach(c => c.renderAll()); }} className="w-full p-4 bg-gray-50 rounded-xl font-bold text-xs" value={activeObject.fontFamily}>
                           {FONT_FAMILIES.map(f => <option key={f} value={f}>{f}</option>)}
                        </select>
                        <div className="grid grid-cols-2 gap-4">
                           <button onClick={() => { activeObject.set('fontWeight', activeObject.fontWeight === 'bold' ? 'normal' : 'bold'); fabricCanvases.current.forEach(c => c.renderAll()); }} className={`p-4 rounded-xl border flex flex-col items-center gap-2 ${activeObject.fontWeight === 'bold' ? 'bg-[#001b3a] text-[#ffcc00]' : 'bg-gray-50'}`}><Bold size={16}/><span className="text-[8px] font-black uppercase">Bold</span></button>
                           <button onClick={() => { activeObject.set('fontStyle', activeObject.fontStyle === 'italic' ? 'normal' : 'italic'); fabricCanvases.current.forEach(c => c.renderAll()); }} className={`p-4 rounded-xl border flex flex-col items-center gap-2 ${activeObject.fontStyle === 'italic' ? 'bg-[#001b3a] text-[#ffcc00]' : 'bg-gray-50'}`}><Italic size={16}/><span className="text-[8px] font-black uppercase">Italic</span></button>
                        </div>
                        <div className="space-y-4">
                          <label className="text-[9px] font-black uppercase opacity-50">Color Palette</label>
                          <div className="grid grid-cols-6 gap-2">
                             {['#001b3a', '#ffcc00', '#d4af37', '#ff0000', '#000000', '#ffffff'].map(c => (
                               <button key={c} onClick={() => { activeObject.set('fill', c); fabricCanvases.current.forEach(c => c.renderAll()); }} className="w-8 h-8 rounded-full border" style={{ background: c }} />
                             ))}
                          </div>
                        </div>
                        <button onClick={() => { fabricCanvases.current.forEach(c => c.remove(activeObject)); setActiveObject(null); }} className="w-full py-5 bg-red-50 text-red-500 rounded-2xl font-black uppercase text-[9px] flex items-center justify-center gap-2"><Trash2 size={16}/> Destroy Node</button>
                      </div>
                    )}

                    {activeObject?.isType('image') && (
                      <div className="space-y-8 animate-slide-up">
                        <p className="text-[10px] font-black uppercase text-[#001b3a] tracking-widest">Pixel Engine</p>
                        {(mode === 'image' || mode === 'poster') && (
                          <button onClick={async () => {
                             setIsLoading(true);
                             try {
                               const res = await Gemini.removeBackground(activeObject.toDataURL());
                               (window as any).fabric.Image.fromURL(res, (img: any) => {
                                  img.set({ left: activeObject.left, top: activeObject.top, scaleX: activeObject.scaleX, scaleY: activeObject.scaleY });
                                  const c = fabricCanvases.current[0];
                                  c.remove(activeObject); c.add(img); c.setActiveObject(img);
                               });
                             } catch(e) { alert("BG Removal Failed"); }
                             finally { setIsLoading(false); }
                          }} className="w-full py-5 bg-[#001b3a] text-[#ffcc00] rounded-2xl font-black uppercase text-[10px] flex items-center justify-center gap-3"><Eraser size={18}/> BG Erase (AI)</button>
                        )}
                        <div className="space-y-4">
                           <label className="text-[9px] font-black uppercase opacity-50">Image Filters</label>
                           <div className="grid grid-cols-2 gap-3">
                              {['Grayscale', 'Sepia', 'Invert', 'Brownie'].map(f => (
                                <button key={f} onClick={() => applyFilter(f)} className="p-3 bg-gray-50 border rounded-xl text-[8px] font-black uppercase hover:border-[#001b3a]">{f}</button>
                              ))}
                              <button onClick={() => applyFilter('None')} className="p-3 bg-gray-900 text-white rounded-xl text-[8px] font-black uppercase col-span-2">Reset Node</button>
                           </div>
                        </div>
                      </div>
                    )}

                    {mode === 'video' && (
                       <div className="space-y-8 animate-slide-up">
                          <p className="text-[10px] font-black uppercase text-[#001b3a] tracking-widest">Color Lab</p>
                          <div className="space-y-6 bg-gray-50 p-6 rounded-3xl border">
                             {['brightness', 'contrast', 'saturation'].map(f => (
                               <div key={f} className="space-y-2">
                                  <label className="text-[8px] font-black uppercase opacity-50 flex justify-between">{f} <span>{(videoFilters as any)[f]}%</span></label>
                                  <input type="range" min="0" max="200" value={(videoFilters as any)[f]} onChange={e => setVideoFilters({...videoFilters, [f]: parseInt(e.target.value)})} className="w-full accent-[#001b3a]" />
                               </div>
                             ))}
                          </div>
                          <button onClick={() => setIsMuted(!isMuted)} className={`w-full p-5 rounded-2xl border flex items-center justify-between transition-all ${isMuted ? 'bg-red-50 text-red-500 border-red-100' : 'bg-[#001b3a] text-[#ffcc00] border-transparent'}`}>
                             <span className="text-[10px] font-black uppercase">{isMuted ? 'Muted' : 'Audio Live'}</span>
                             {isMuted ? <VolumeX size={18}/> : <Volume2 size={18}/>}
                          </button>
                       </div>
                    )}
                 </div>
              </aside>
           </div>

           <div className="lg:hidden fixed bottom-0 left-0 w-full bg-[#001b3a] text-white flex overflow-x-auto no-scrollbar items-center h-20 z-[2100] shadow-[0_-15px_40px_rgba(0,0,0,0.3)] no-print px-4 gap-6">
            <MobileTab icon={<LayoutTemplate size={24}/>} label="Tools" active={mobilePanel === 'studio'} onClick={() => setMobilePanel(mobilePanel === 'studio' ? 'none' : 'studio')} />
            <MobileTab icon={<Smartphone size={24}/>} label="AI Hub" active={mobilePanel === 'magic'} onClick={() => setMobilePanel(mobilePanel === 'magic' ? 'none' : 'magic')} />
            <MobileTab icon={<Sliders size={24}/>} label="Props" active={mobilePanel === 'layers'} onClick={() => setMobilePanel(mobilePanel === 'layers' ? 'none' : 'layers')} />
            <button onClick={() => setView('dashboard')} className="flex flex-col items-center gap-1.5 opacity-40 flex-shrink-0"><Rocket size={24}/><span className="text-[8px] font-black uppercase tracking-widest">Exit</span></button>
          </div>

          {mobilePanel !== 'none' && (
             <div className="lg:hidden fixed inset-x-0 bottom-20 z-[2000] bg-white rounded-t-[3.5rem] p-10 shadow-[0_-30px_70px_rgba(0,0,0,0.2)] border-t border-gray-100 max-h-[70vh] overflow-y-auto animate-slide-up no-print pb-24">
                <div className="flex justify-between items-center mb-8 sticky top-0 bg-white py-2 z-20">
                   <h3 className="text-xl font-black text-[#001b3a] uppercase tracking-tighter">{mobilePanel} Engine</h3>
                   <button onClick={() => setMobilePanel('none')} className="p-4 bg-gray-50 rounded-full text-[#001b3a]"><X size={20}/></button>
                </div>
                {mobilePanel === 'studio' && (
                   <div className="grid grid-cols-2 gap-4">
                      <ToolBtn icon={<TypeIcon size={20}/>} label="Add Text" onClick={() => { fabricCanvases.current[0].add(new (window as any).fabric.IText('New Text', { left: 50, top: 50, fontSize: 50 })); setMobilePanel('none'); }} />
                      <ToolBtn icon={<Upload size={20}/>} label="Import" onClick={() => { fileInputRef.current?.click(); setMobilePanel('none'); }} />
                   </div>
                )}
                {mobilePanel === 'magic' && (
                   <div className="space-y-6">
                      <textarea id="ai-mobile" placeholder="Describe manifestation..." className="w-full h-32 bg-gray-50 border rounded-3xl p-6 text-sm outline-none" />
                      <button onClick={() => handleAI((document.getElementById('ai-mobile') as any).value)} className="w-full py-6 bg-[#001b3a] text-[#ffcc00] rounded-[2rem] font-black uppercase shadow-2xl">Manifest Hub</button>
                   </div>
                )}
             </div>
          )}
        </div>
      )}

      {showGlobalUI && <Footer />}

      <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*,application/pdf" onChange={handleFileUpload} />
      <input type="file" ref={audioInputRef} className="hidden" accept="audio/*" onChange={handleMusicUpload} />
    </div>
  );
};

// --- SUB-COMPONENTS ---
const Nav = ({ user, setView }: any) => (
  <nav className="fixed top-0 left-0 w-full z-[1000] glass-panel border-b border-gray-100 px-6 lg:px-16 py-4 flex items-center justify-between no-print shadow-sm">
    <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('landing')}>
      <Logo />
    </div>
    <div className="hidden lg:flex items-center gap-10 text-[10px] font-black uppercase tracking-widest text-[#001b3a]/40">
      <button onClick={() => setView('landing')} className="hover:text-[#001b3a] transition-colors">Platform</button>
      <button onClick={() => user ? setView('dashboard') : setView('auth')} className="hover:text-[#001b3a] transition-colors">Studio</button>
      <button className="hover:text-[#001b3a] transition-colors">Enterprise</button>
    </div>
    <div className="flex items-center gap-4">
      {user ? (
        <button onClick={() => setView('dashboard')} className="px-8 py-3 bg-[#001b3a] text-white rounded-full font-black text-[10px] uppercase shadow-xl hover:scale-105 transition-all">Studio</button>
      ) : (
        <button onClick={() => setView('auth')} className="px-8 py-3 bg-[#001b3a] text-white rounded-full font-black text-[10px] uppercase shadow-xl hover:scale-105 transition-all">Login</button>
      )}
    </div>
  </nav>
);

const Footer = () => (
  <footer className="bg-[#001b3a] text-white pt-24 pb-16 px-6 lg:px-24 border-t border-white/5 no-print">
    <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-16 border-b border-white/5 pb-16 mb-16">
      <div className="space-y-6 col-span-1">
        <Logo className="invert brightness-200 grayscale-0 scale-75 origin-left" />
        <p className="text-gray-400 text-sm leading-relaxed">Kanha Pixa: Transforming visionary thoughts into cinematic reality through distributed AI systems.</p>
      </div>
      <div>
        <h4 className="text-[10px] font-black uppercase text-[#ffcc00] mb-8 tracking-widest">Platform</h4>
        <ul className="space-y-4 text-sm text-gray-500 font-medium">
          <li className="hover:text-white cursor-pointer">Motion Graphics</li>
          <li className="hover:text-white cursor-pointer">Brand Identity</li>
          <li className="hover:text-white cursor-pointer">PDF Engine</li>
        </ul>
      </div>
      <div>
        <h4 className="text-[10px] font-black uppercase text-[#ffcc00] mb-8 tracking-widest">Legal</h4>
        <ul className="space-y-4 text-sm text-gray-500 font-medium">
          <li className="hover:text-white cursor-pointer">Privacy Protocol</li>
          <li className="hover:text-white cursor-pointer">Terms of Service</li>
          <li className="hover:text-white cursor-pointer">Usage Policy</li>
        </ul>
      </div>
      <div>
        <h4 className="text-[10px] font-black uppercase text-[#ffcc00] mb-8 tracking-widest">Connect</h4>
        <div className="flex gap-4 mt-2">
          <Twitter size={18} className="text-gray-500 hover:text-white cursor-pointer transition-colors" />
          <Linkedin size={18} className="text-gray-500 hover:text-white cursor-pointer transition-colors" />
          <Globe2 size={18} className="text-gray-500 hover:text-white cursor-pointer transition-colors" />
        </div>
      </div>
    </div>
    <div className="text-center md:text-left">
      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-gray-600">&copy; 2025 Kanha Pixa AI Design Cloud. All Rights Reserved.</p>
    </div>
  </footer>
);

const FeatureItem = ({ icon, title, desc }: any) => (
  <div className="p-10 bg-white border border-gray-100 rounded-[3rem] shadow-sm hover:shadow-2xl transition-all hover:-translate-y-2 group text-center md:text-left">
    <div className="w-16 h-16 bg-[#001b3a] text-[#ffcc00] rounded-2xl flex items-center justify-center mb-10 transition-transform group-hover:rotate-6 shadow-lg mx-auto md:mx-0">{icon}</div>
    <h3 className="text-xl font-black text-[#001b3a] uppercase tracking-tighter mb-4">{title}</h3>
    <p className="text-gray-500 text-sm leading-relaxed">{desc}</p>
  </div>
);

const StudioCard = ({ icon, title, color, onClick }: any) => (
  <button onClick={onClick} className="bg-white p-12 rounded-[4.5rem] shadow-sm hover:shadow-2xl transition-all text-left border border-gray-100 group relative overflow-hidden active:scale-95">
    <div className={`w-16 h-16 ${color} rounded-2xl flex items-center justify-center mb-10 text-white shadow-lg transition-all group-hover:rotate-6`}>{icon}</div>
    <h3 className="text-2xl font-black text-[#001b3a] uppercase tracking-tighter mb-2">{title}</h3>
    <div className="flex items-center gap-2 text-[#001b3a]/50 font-black text-[10px] uppercase tracking-widest mt-8 group-hover:text-[#001b3a] transition-colors">Enter Hub <ChevronRight size={14} className="group-hover:translate-x-2 transition-transform"/></div>
  </button>
);

const ToolBtn = ({ icon, label, onClick }: any) => (
  <button onClick={onClick} className="w-full flex items-center gap-5 p-5 rounded-2xl font-black text-[10px] uppercase tracking-widest text-gray-400 hover:text-[#001b3a] hover:bg-gray-50 transition-all">
     {icon} {label}
  </button>
);

const MobileTab = ({ icon, label, active, onClick }: any) => (
  <button onClick={onClick} className={`flex flex-col items-center gap-1.5 transition-all flex-shrink-0 ${active ? 'text-[#ffcc00] scale-110' : 'opacity-40'}`}>
    {icon}
    <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
  </button>
);

export default App;
