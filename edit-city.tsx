import React, { useState } from 'react';
import { ArrowLeft, Home, ChevronRight } from 'lucide-react';

export default function EditCity({ name, cityId, onBack, onNavigateToPrivacy, onSave, onDelete }: { name: string, cityId?: string, onBack: () => void, onNavigateToPrivacy: () => void, onSave: () => void, onDelete?: () => void }) {
    const [loading, setLoading] = useState(false);
    const [currentName, setCurrentName] = useState(name);

    React.useEffect(() => {
        if (cityId) {
            const cities = JSON.parse(localStorage.getItem('profileCities') || '[]');
            const city = cities.find((c: any) => c.id === cityId);
            if (city) {
                setCurrentName(city.name);
            }
        }
    }, [cityId]);
    
    const handleSave = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            const cities = JSON.parse(localStorage.getItem('profileCities') || '[]');
            if (cityId) {
                const index = cities.findIndex((c: any) => c.id === cityId);
                if (index !== -1) {
                    cities[index] = { ...cities[index], name: currentName };
                }
            } else {
                cities.push({ id: Date.now().toString(), name: currentName, privacy: 'Public' });
            }
            localStorage.setItem('profileCities', JSON.stringify(cities));
            window.dispatchEvent(new Event('profileUpdated'));
            onSave();
        }, 1500);
    };

    const handleDelete = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            const cities = JSON.parse(localStorage.getItem('profileCities') || '[]');
            const newCities = cities.filter((c: any) => c.id !== cityId);
            localStorage.setItem('profileCities', JSON.stringify(newCities));
            window.dispatchEvent(new Event('profileUpdated'));
            if (onDelete) onDelete();
        }, 1500);
    };

    return (
        <div className="bg-gray-100 h-[100dvh] flex flex-col overflow-hidden">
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
                <h1 className="font-bold text-lg flex-1 text-center pr-6">Save City</h1>
            </div>

            {loading && (
                <div className="w-full h-[6px] bg-gray-200 overflow-hidden z-50">
                    <div className="h-full bg-black animate-progress-bar"></div>
                </div>
            )}

            <div className="p-4 bg-white border-b border-gray-200 flex-1 overflow-y-auto [&::-webkit-scrollbar]:hidden">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                        <Home size={20} className="text-gray-600"/>
                    </div>
                    <span className="font-semibold text-lg">{currentName}</span>
                </div>

                <div className="flex flex-col gap-4">
                    <div className="flex justify-between items-center cursor-pointer mt-4" onClick={onNavigateToPrivacy}>
                        <span className="font-semibold">Share with public</span>
                        <ChevronRight size={24} className="text-gray-500" />
                    </div>
                </div>
            </div>

            <div className="p-4 bg-white mt-auto flex gap-3 border-t border-gray-200 w-full mb-0 pb-6">
                {cityId && (
                    <button 
                        className="flex-1 h-[40px] bg-white border border-black text-black rounded-lg font-semibold text-lg active:scale-95 transition-transform"
                        onClick={handleDelete}
                    >
                        Delete
                    </button>
                )}
                <button 
                className="flex-1 h-[40px] bg-black text-white rounded-lg font-semibold text-lg active:scale-95 transition-transform"
                onClick={handleSave}
                >
                Save
                </button>
            </div>
        </div>
    );
}
