import React, { useState, useEffect } from 'react';
import { ArrowLeft, Briefcase, ChevronRight } from 'lucide-react';

export default function EditWorkplace1({ workId, onBack, onNavigateToPrivacy, onSave, onDelete }: { workId: string, onBack: () => void, onNavigateToPrivacy: () => void, onSave: () => void, onDelete: () => void }) {
    const [isChecked, setIsChecked] = useState(true);
    const [position, setPosition] = useState('');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    
    useEffect(() => {
        const works = JSON.parse(localStorage.getItem('profileWorks') || '[]');
        const work = works.find((w: any) => w.id === workId);
        if (work) {
            setName(work.name);
            setPosition(work.position || '');
            setIsChecked(work.isCurrent ?? true);
        }
    }, [workId]);

    const handleSave = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            const works = JSON.parse(localStorage.getItem('profileWorks') || '[]');
            const updated = works.map((w: any) => w.id === workId ? { ...w, position, isCurrent: isChecked } : w);
            localStorage.setItem('profileWorks', JSON.stringify(updated));
            window.dispatchEvent(new Event('profileUpdated'));
            onSave();
        }, 1500);
    };

    const handleDelete = () => {
        setLoading(true);
        setShowModal(false);
        setTimeout(() => {
            setLoading(false);
            const works = JSON.parse(localStorage.getItem('profileWorks') || '[]');
            const updated = works.filter((w: any) => w.id !== workId);
            localStorage.setItem('profileWorks', JSON.stringify(updated));
            window.dispatchEvent(new Event('profileUpdated'));
            onDelete();
        }, 1500);
    };

    return (
        <div className="bg-gray-100 min-h-screen">
            <style>{`
                  @keyframes progress-bar {
                    0% { width: 0%; }
                    100% { width: 100%; }
                  }
                  .animate-progress-bar {
                    animation: progress-bar 1.5s ease-out forwards;
                  }
                  input[type=number]::-webkit-inner-spin-button,
                  input[type=number]::-webkit-outer-spin-button {
                    -webkit-appearance: none;
                    margin: 0;
                  }
                `}</style>

            {/* Top Bar */}
             <div className="sticky top-0 bg-white p-3 flex items-center z-40 border-b border-gray-200">
                <button onClick={onBack} className="flex-shrink-0 active:scale-95 transition-transform mr-3">
                    <ArrowLeft size={24} />
                </button>
                <h1 className="font-bold text-lg flex-1 text-center pr-6">Edit Workplace</h1>
            </div>

            {loading && (
                <div className="w-full h-[6px] bg-gray-200 overflow-hidden z-50">
                    <div className="h-full bg-black animate-progress-bar"></div>
                </div>
            )}

            <div className="p-4 bg-white border-b border-gray-200">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                        <Briefcase size={20} className="text-gray-600"/>
                    </div>
                    <span className="font-semibold text-lg">{name}</span>
                </div>

                <div className="flex flex-col gap-4">
                    <input type="text" placeholder="Add position" value={position} onChange={(e) => setPosition(e.target.value)} className="w-full bg-gray-100 rounded-lg p-3 outline-none"/>
                    <input type="text" placeholder="Add Description" className="w-full bg-gray-100 rounded-lg p-3 outline-none"/>
                    
                    <div className="border-b border-gray-200 my-2"></div>
                    
                    <div className="flex justify-between items-center cursor-pointer" onClick={() => setIsChecked(!isChecked)}>
                        <span className='font-semibold'>I currently work here</span>
                        <div className={`w-5 h-5 border-2 border-black rounded flex items-center justify-center ${isChecked ? 'bg-black' : ''}`}>
                            {isChecked && <span className="text-white text-sm font-bold">✓</span>}
                        </div>
                    </div>

                    <div className="flex flex-col gap-2">
                        <span className="font-semibold">Start Date</span>
                        <div className="flex gap-2">
                            <input type="number" placeholder="Day" className="w-1/4 bg-gray-100 rounded p-2 outline-none"/>
                            <input type="number" placeholder="Month" className="w-1/4 bg-gray-100 rounded p-2 outline-none"/>
                            <input type="number" placeholder="Year" className="w-2/4 bg-gray-100 rounded p-2 outline-none"/>
                        </div>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                        <span className="font-semibold">End Date</span>
                        <div className="flex gap-2">
                            <input type="number" placeholder="Day" className="w-1/4 bg-gray-100 rounded p-2 outline-none"/>
                            <input type="number" placeholder="Month" className="w-1/4 bg-gray-100 rounded p-2 outline-none"/>
                            <input type="number" placeholder="Year" className="w-2/4 bg-gray-100 rounded p-2 outline-none"/>
                        </div>
                    </div>

                    <div className="flex justify-between items-center cursor-pointer mt-4" onClick={onNavigateToPrivacy}>
                        <span className="font-semibold">Share with public</span>
                        <ChevronRight size={24} className="text-gray-500" />
                    </div>
                </div>
            </div>

            <div className="p-4 bg-white mt-auto flex gap-3 border-t border-gray-200 w-full mb-0 pb-6">
                <button 
                  className="flex-1 h-[40px] bg-white border border-black text-black rounded-lg font-semibold text-lg active:scale-95 transition-transform"
                  onClick={() => setShowModal(true)}
                >
                  Delete
                </button>
                <button 
                  className="flex-1 h-[40px] bg-black text-white rounded-lg font-semibold text-lg active:scale-95 transition-transform"
                  onClick={handleSave}
                >
                  Save
                </button>
            </div>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ backgroundColor: 'rgba(255, 255, 255, 0.8)' }}>
                     <div className="absolute inset-0" onClick={() => setShowModal(false)}></div>
                     <div className="relative bg-white shadow-xl rounded-lg w-[85%] max-w-[400px] p-5 flex flex-col items-center">
                         <h2 className="font-bold text-lg mb-2 text-center">Remove Work Experience</h2>
                         <p className="text-gray-600 text-center mb-6 text-sm">Are you sure you want to delete this experience?</p>
                         <div className="w-full flex flex-col gap-3">
                             <button className="w-full py-2 bg-black text-white font-semibold rounded-lg active:scale-95 transition-transform" onClick={handleDelete}>
                                 Remove
                             </button>
                             <button className="w-full py-2 bg-white text-black border border-gray-300 font-semibold rounded-lg active:scale-95 transition-transform" onClick={() => setShowModal(false)}>
                                 Cancel
                             </button>
                         </div>
                     </div>
                </div>
            )}
        </div>
    );
}
