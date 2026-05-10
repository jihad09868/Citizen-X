import React, { useState, useEffect } from 'react';
import { ArrowLeft, GraduationCap, ChevronRight } from 'lucide-react';

export default function EditSchool({ name, schoolId, onBack, onNavigateToPrivacy, onSave, onDelete }: { name: string, schoolId?: string, onBack: () => void, onNavigateToPrivacy: () => void, onSave: () => void, onDelete?: () => void }) {
    const [isChecked, setIsChecked] = useState(true);
    const [loading, setLoading] = useState(false);
    const [currentName, setCurrentName] = useState(name);

    useEffect(() => {
        if (schoolId) {
            const schools = JSON.parse(localStorage.getItem('profileSchools') || '[]');
            const school = schools.find((s: any) => s.id === schoolId);
            if (school) {
                setCurrentName(school.name);
                setIsChecked(school.isGraduated);
            }
        }
    }, [schoolId]);
    
    const handleSave = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            const schools = JSON.parse(localStorage.getItem('profileSchools') || '[]');
            if (schoolId) {
                const index = schools.findIndex((s: any) => s.id === schoolId);
                if (index !== -1) {
                    schools[index] = { ...schools[index], name: currentName, isGraduated: isChecked };
                }
            } else {
                schools.push({ id: Date.now().toString(), name: currentName, isGraduated: isChecked, privacy: 'Public' });
            }
            localStorage.setItem('profileSchools', JSON.stringify(schools));
            window.dispatchEvent(new Event('profileUpdated'));
            onSave();
        }, 1500);
    };

    const handleDelete = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            const schools = JSON.parse(localStorage.getItem('profileSchools') || '[]');
            const newSchools = schools.filter((s: any) => s.id !== schoolId);
            localStorage.setItem('profileSchools', JSON.stringify(newSchools));
            window.dispatchEvent(new Event('profileUpdated'));
            if (onDelete) onDelete();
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
                <h1 className="font-bold text-lg flex-1 text-center pr-6">Save School</h1>
            </div>

            {loading && (
                <div className="w-full h-[6px] bg-gray-200 overflow-hidden z-50">
                    <div className="h-full bg-black animate-progress-bar"></div>
                </div>
            )}

            <div className="p-4 bg-white border-b border-gray-200">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center">
                        <GraduationCap size={20} className="text-gray-600"/>
                    </div>
                    <span className="font-semibold text-lg">{currentName}</span>
                </div>

                <div className="flex flex-col gap-4">
                    <input type="text" placeholder="Add Description" className="w-full bg-gray-100 rounded-lg p-3 outline-none"/>
                    
                    <div className="border-b border-gray-200 my-2"></div>
                    
                    <div className="flex justify-between items-center cursor-pointer" onClick={() => setIsChecked(!isChecked)}>
                        <span className='font-semibold'>Studied</span>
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
                {schoolId && (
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
