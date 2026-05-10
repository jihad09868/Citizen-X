import React, { useState } from 'react';
import { ArrowLeft, Search, MapPin } from 'lucide-react';

export default function SearchHometown({ onBack, onNavigateToEditHometown }: { onBack: () => void, onNavigateToEditHometown: (name: string) => void }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<{ name: string }[] | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSearch = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            setResults(query ? [{ name: query }] : []);
        }, 1000);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleSearch();
    };

    const handleResultClick = (name: string) => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            onNavigateToEditHometown(name);
        }, 1500);
    };

    return (
        <div className="bg-gray-100 min-h-screen flex flex-col">
            <style>{`
                  @keyframes progress-bar {
                    0% { width: 0%; }
                    100% { width: 100%; }
                  }
                  .animate-progress-bar {
                    animation: progress-bar 1.5s ease-out forwards;
                  }
                `}</style>
            {/* Top Bar */}
            <div className="sticky top-0 bg-white p-3 flex items-center z-40 border-b border-gray-200">
                <button onClick={onBack} className="flex-shrink-0 active:scale-95 transition-transform mr-3">
                    <ArrowLeft size={24} />
                </button>
                <h1 className="font-bold text-lg flex-1 text-center pr-6">Search Hometown</h1>
            </div>
            
            {loading && (
                <div className="w-full h-[6px] bg-gray-200 overflow-hidden z-50">
                    <div className="h-full bg-black animate-progress-bar"></div>
                </div>
            )}

            <div className="p-4 bg-white flex-1">
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Search for your hometown"
                        className="flex-1 bg-gray-100 rounded-full px-4 py-2 text-sm outline-none"
                    />
                    <button onClick={handleSearch} className="bg-gray-200 rounded-full p-2 active:scale-95 transition-transform">
                        <Search size={20} />
                    </button>
                </div>
                {results && results.map((res, i) => (
                    <div key={i} className="flex items-center gap-3 py-4 bg-white mt-2 cursor-pointer border-b border-gray-200" onClick={() => handleResultClick(res.name)}>
                        <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                            <MapPin size={20} className="text-gray-600"/>
                        </div>
                        <span>{res.name}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
