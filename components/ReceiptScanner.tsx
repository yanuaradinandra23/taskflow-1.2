
import React, { useState, useRef } from 'react';
import { Camera, Upload, Loader2, X, Sparkles, ScanLine, ShoppingBag, CheckCircle, ArrowRight, AlertCircle, PlayCircle } from 'lucide-react';
import * as dataService from '../services/dataService';

interface ReceiptScannerProps {
    onClose: () => void;
    onScanComplete: (transaction: any) => void;
}

const ReceiptScanner: React.FC<ReceiptScannerProps> = ({ onClose, onScanComplete }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [result, setResult] = useState<dataService.ScanResult | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
          setErrorMsg("Image is too large. Max 5MB.");
          return;
      }
      setErrorMsg(null);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleScan = async () => {
    if (!imagePreview) return;
    setIsScanning(true);
    setErrorMsg(null);
    setResult(null);

    try {
        const scanResult = await dataService.scanReceipt(imagePreview);
        if (scanResult && scanResult.receipt) {
            setResult(scanResult);
        } else {
            throw new Error("Invalid response structure from server.");
        }
    } catch (e: any) {
        console.error("Scan Error:", e);
        const errMessage = e?.message || String(e);
        let msg = "Failed to analyze receipt.";
        
        if (errMessage.includes("503")) msg = "Service unavailable (Check API Key or DB).";
        else if (errMessage.includes("500")) msg = "Server error processing image.";
        else if (errMessage.includes("Offline")) msg = "Cannot scan while offline.";
        else if (errMessage.includes("400")) msg = "Invalid image or request.";
        
        setErrorMsg(msg);
        setResult(null);
    } finally {
        setIsScanning(false);
    }
  };

  const handleDemoScan = () => {
      setIsScanning(true);
      setErrorMsg(null);
      
      // Simulate network delay for realism
      setTimeout(() => {
          setResult({
              success: true,
              receipt: {
                  merchant_name: "Starbucks Coffee",
                  date: new Date().toISOString().split('T')[0],
                  total_price: 108000,
                  category: "Food & Beverage",
                  items: [
                      { name: "Caffe Latte Grande", qty: 1, price: 58000 },
                      { name: "Almond Croissant", qty: 1, price: 50000 }
                  ]
              },
              matchedTasks: [],
              expenseSaved: false
          });
          setIsScanning(false);
      }, 2000);
  };

  const handleFinish = () => {
      if (result && result.receipt) {
          const transaction = {
              id: crypto.randomUUID(), 
              amount: result.receipt.total_price || 0,
              description: `${result.receipt.merchant_name || 'Unknown'} (Scan)`,
              category: result.receipt.category || 'General',
              type: 'expense',
              date: result.receipt.date || new Date().toISOString().split('T')[0]
          };
          onScanComplete(transaction);
      }
      onClose();
  };

  const formatRupiah = (num: number) => {
     return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(num || 0);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white dark:bg-[#1a1a1a] w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 dark:border-[#333] flex flex-col max-h-[90vh] overflow-hidden relative">
        
        {/* HUD Decoration */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 via-pink-500 to-indigo-500"></div>
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-[#2f2f2f] flex justify-between items-center bg-slate-50/50 dark:bg-[#202020]">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/30 text-purple-600 rounded-lg">
                    <ScanLine className="w-5 h-5" />
                </div>
                <div>
                    <h3 className="font-bold text-slate-800 dark:text-white">AI Receipt Scanner</h3>
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Gemini Vision 2.5</p>
                </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 dark:hover:bg-[#333] rounded-full text-slate-400 transition-colors">
                <X className="w-5 h-5" />
            </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
            
            {/* Error Message */}
            {errorMsg && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 rounded-xl flex items-start gap-2 text-red-600 dark:text-red-400 text-sm">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <span>{errorMsg}</span>
                </div>
            )}

            {/* Step 1: Upload */}
            {!result && (
                <div className="space-y-6">
                    <div 
                        className={`
                            border-2 border-dashed rounded-2xl flex flex-col items-center justify-center h-64 transition-all relative overflow-hidden group
                            ${imagePreview ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/10' : 'border-slate-300 dark:border-[#333] hover:border-purple-400 bg-slate-50 dark:bg-[#151515]'}
                        `}
                    >
                        {imagePreview ? (
                            <>
                                <img src={imagePreview} alt="Preview" className="w-full h-full object-contain p-2" />
                                <button onClick={() => setImagePreview(null)} className="absolute top-2 right-2 bg-black/50 text-white p-2 rounded-full hover:bg-red-500 transition-colors">
                                    <X className="w-4 h-4" />
                                </button>
                            </>
                        ) : (
                            <div className="text-center p-6 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                                <div className="w-16 h-16 bg-white dark:bg-[#252525] rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm group-hover:scale-110 transition-transform">
                                    <Upload className="w-8 h-8 text-slate-400 group-hover:text-purple-500" />
                                </div>
                                <p className="text-slate-600 dark:text-slate-300 font-medium">Click to Upload Receipt</p>
                                <p className="text-xs text-slate-400 mt-2">Supports JPG, PNG (Max 5MB)</p>
                            </div>
                        )}
                        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                        
                        {/* Scanning Animation Overlay */}
                        {isScanning && (
                            <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center z-10 backdrop-blur-sm">
                                <div className="relative">
                                    <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                                    <Sparkles className="w-6 h-6 text-purple-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                                </div>
                                <p className="text-white font-bold mt-4 animate-pulse">Analyzing Receipt...</p>
                                <p className="text-purple-200 text-xs mt-1">Extracting items & prices</p>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-3">
                        <button 
                            onClick={handleDemoScan}
                            disabled={isScanning}
                            className="px-4 py-3.5 bg-slate-100 dark:bg-[#333] text-slate-600 dark:text-slate-300 font-bold text-sm rounded-xl hover:bg-slate-200 dark:hover:bg-[#444] transition-colors flex items-center gap-2"
                            title="See example result"
                        >
                            <PlayCircle className="w-4 h-4" /> Demo
                        </button>
                        <button 
                            onClick={handleScan}
                            disabled={!imagePreview || isScanning}
                            className={`flex-1 py-3.5 rounded-xl font-bold text-sm shadow-lg flex items-center justify-center gap-2 transition-all ${!imagePreview || isScanning ? 'bg-slate-200 dark:bg-[#333] text-slate-400 cursor-not-allowed' : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:shadow-purple-500/20 hover:scale-[1.02]'}`}
                        >
                            <Camera className="w-4 h-4" /> Scan Now
                        </button>
                    </div>
                </div>
            )}

            {/* Step 2: Result Preview */}
            {result && result.receipt && (
                <div className="animate-slide-up space-y-4">
                    {/* Digital Receipt Ticket */}
                    <div className="bg-slate-50 dark:bg-[#252525] border border-slate-200 dark:border-[#333] rounded-xl p-4 relative overflow-hidden">
                        {/* Zigzag bottom decoration (CSS approximation) */}
                        <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-slate-300 dark:via-slate-600 to-transparent opacity-20"></div>
                        
                        <div className="text-center border-b border-dashed border-slate-300 dark:border-[#444] pb-4 mb-4">
                            <h2 className="text-xl font-bold text-slate-800 dark:text-white uppercase tracking-wider">{result.receipt.merchant_name}</h2>
                            <p className="text-xs text-slate-500">{result.receipt.date}</p>
                            <span className="inline-block mt-2 px-2 py-0.5 bg-slate-200 dark:bg-[#333] text-slate-600 dark:text-slate-300 text-[10px] font-bold uppercase rounded">
                                {result.receipt.category}
                            </span>
                        </div>

                        <div className="space-y-2 mb-4 max-h-40 overflow-y-auto custom-scrollbar">
                            {result.receipt.items && result.receipt.items.length > 0 ? (
                                result.receipt.items.map((item, idx) => (
                                    <div key={idx} className="flex justify-between text-xs">
                                        <span className="text-slate-700 dark:text-slate-300 flex-1">
                                            {item.qty > 1 && <span className="font-mono text-slate-400 mr-1">{item.qty}x</span>}
                                            {item.name}
                                        </span>
                                        <span className="text-slate-900 dark:text-white font-mono">{formatRupiah(item.price * item.qty)}</span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center text-xs text-slate-400 italic">No specific items detected.</div>
                            )}
                        </div>

                        <div className="flex justify-between items-center pt-2 border-t border-dashed border-slate-300 dark:border-[#444]">
                            <span className="font-bold text-slate-800 dark:text-white">TOTAL</span>
                            <span className="font-bold text-lg text-purple-600 dark:text-purple-400">{formatRupiah(result.receipt.total_price)}</span>
                        </div>
                    </div>

                    {/* Automations Report */}
                    <div className="space-y-2">
                        {result.matchedTasks && result.matchedTasks.length > 0 && (
                            <div className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-900/10 border border-green-100 dark:border-green-900/20 rounded-lg">
                                <CheckCircle className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-xs font-bold text-green-800 dark:text-green-300">To-Do List Updated</p>
                                    <p className="text-[10px] text-green-700 dark:text-green-400 mt-0.5">
                                        Marked as done: {result.matchedTasks.join(', ')}
                                    </p>
                                </div>
                            </div>
                        )}
                        <div className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/20 rounded-lg">
                            <ShoppingBag className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                            <div>
                                <p className="text-xs font-bold text-blue-800 dark:text-blue-300">Expense Recorded</p>
                                <p className="text-[10px] text-blue-700 dark:text-blue-400 mt-0.5">
                                    Added to Finance Module automatically.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button 
                            onClick={() => setResult(null)}
                            className="px-4 py-3 bg-slate-100 dark:bg-[#333] text-slate-600 dark:text-slate-300 rounded-xl font-bold text-sm hover:bg-slate-200"
                        >
                            Retry
                        </button>
                        <button 
                            onClick={handleFinish}
                            className="flex-1 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-sm hover:shadow-lg transition-all flex items-center justify-center gap-2"
                        >
                            Save Transaction <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default ReceiptScanner;
