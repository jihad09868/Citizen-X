import React, { useState } from 'react';
import { ArrowLeft, ChevronDown } from 'lucide-react';

export default function EditRelationship({ relationshipId, onBack, onSave, onDelete }: { relationshipId?: string, onBack: () => void, onSave: () => void, onDelete?: () => void }) {
    const [status, setStatus] = useState('');
    const [showOptions, setShowOptions] = useState(false);
    const [loading, setLoading] = useState(false);

    React.useEffect(() => {
        if (relationshipId) {
            const relationships = JSON.parse(localStorage.getItem('profileRelationship') || '[]');
            const rel = relationships.find((r: any) => r.id === relationshipId);
            if (rel) {
                setStatus(rel.name);
            }
        }
    }, [relationshipId]);
    
    const options = [
        'Single',
        'In a relationship',
        'Engaged',
        'Married',
        'In a civil union',
        'In a domestic partnership',
        'In an open relationship',
        "It's Complicated",
        'Separated',
        'Divorced',
        'Widowed'
    ];

    const handleSelect = (opt: string) => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            setStatus(opt);
            setShowOptions(false);
        }, 1000);
    };

    const handleSave = () => {
        if (!status) return;
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            const relationships = JSON.parse(localStorage.getItem('profileRelationship') || '[]');
            if (relationshipId) {
                const index = relationships.findIndex((r: any) => r.id === relationshipId);
                if (index !== -1) {
                    relationships[index] = { ...relationships[index], name: status };
                }
            } else {
                relationships.push({ id: Date.now().toString(), name: status, privacy: 'Public' });
            }
            localStorage.setItem('profileRelationship', JSON.stringify(relationships));
            window.dispatchEvent(new Event('profileUpdated'));
            onSave();
        }, 1500);
    };

    const handleDelete = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            const relationships = JSON.parse(localStorage.getItem('profileRelationship') || '[]');
            const newRelationships = relationships.filter((r: any) => r.id !== relationshipId);
            localStorage.setItem('profileRelationship', JSON.stringify(newRelationships));
            window.dispatchEvent(new Event('profileUpdated'));
            if (onDelete) onDelete();
        }, 1500);
    };

    return (
        <div className="bg-gray-100 h-[100dvh] flex flex-col overflow-hidden relative">
            <style>{`
                  @keyframes progress-bar {
                    0% { width: 0%; }
                    100% { width: 100%; }
                  }
                  .animate-progress-bar {
                    animation: progress-bar 1.5s ease-out forwards;
                  }
                  @keyframes slideUp {
                    from { transform: translateY(100%); }
                    to { transform: translateY(0); }
                  }
                  .animate-slide-up {
                    animation: slideUp 0.3s ease-out forwards;
                  }
                `}</style>
             {/* Top Bar */}
             <div className="sticky top-0 bg-white p-3 flex items-center z-40 border-b border-gray-200">
                <button onClick={onBack} className="flex-shrink-0 active:scale-95 transition-transform mr-3">
                    <ArrowLeft size={24} />
                </button>
                <h1 className="font-bold text-lg flex-1 text-center pr-6">Add Relationship status</h1>
            </div>

            {loading && (
                <div className="w-full h-[6px] bg-gray-200 overflow-hidden z-50">
                    <div className="h-full bg-black animate-progress-bar"></div>
                </div>
            )}

            <div className="p-4 flex-1">
                <span className="text-gray-500 font-semibold mb-2 block px-1 text-sm">Status</span>
                <div 
                    className="flex items-center justify-between p-3 border border-gray-400 rounded-lg bg-white cursor-pointer active:scale-[0.98] transition-transform"
                    onClick={() => setShowOptions(true)}
                >
                    <span className={`text-lg ${status ? 'text-black font-semibold' : 'text-gray-400'}`}>{status || 'Select'}</span>
                    <ChevronDown size={20} className="text-gray-500" />
                </div>
            </div>

            <div className="p-4 bg-white mt-auto flex gap-3 border-t border-gray-200 w-full mb-0 pb-6">
                {relationshipId && (
                    <button 
                        className="flex-1 h-[40px] bg-white border border-black text-black rounded-lg font-semibold text-lg active:scale-95 transition-transform"
                        onClick={handleDelete}
                    >
                        Delete
                    </button>
                )}
                <button 
                className={`flex-1 h-[40px] rounded-lg font-semibold text-lg transition-transform ${status ? 'bg-black text-white active:scale-95' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
                onClick={handleSave}
                disabled={!status}
                >
                Save
                </button>
            </div>

            {showOptions && (
                <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/20">
                    <div className="flex-1" onClick={() => setShowOptions(false)}></div>
                    <div className="bg-white rounded-t-xl overflow-hidden animate-slide-up max-h-[70vh] flex flex-col">
                        <div className="p-4 border-b border-gray-200 sticky top-0 bg-white">
                            <h2 className="font-bold text-lg text-center">Select Status</h2>
                        </div>
                        <div className="overflow-y-auto p-2 [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none' }}>
                            {options.map((opt) => (
                                <div 
                                    key={opt}
                                    className="p-4 border-b border-gray-100 cursor-pointer  transition-colors text-lg"
                                    onClick={() => handleSelect(opt)}
                                >
                                    {opt}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
