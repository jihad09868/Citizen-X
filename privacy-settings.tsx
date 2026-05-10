import React, { useState } from 'react';
import { ArrowLeft, Globe, Users, User, Lock } from 'lucide-react';

export default function PrivacySettings({ onBack, onDone }: { onBack: () => void, onDone: (option: string) => void }) {
    const [selected, setSelected] = useState('Public');
    const options = [
        { label: 'Public', icon: Globe },
        { label: 'Friends of Friends', icon: Users },
        { label: 'Friends', icon: Users },
        { label: 'Only me', icon: Lock }
    ];

    return (
        <div className="bg-white min-h-screen flex flex-col">
            <div className="sticky top-0 bg-white p-3 flex items-center z-40 border-b border-gray-200">
                <button onClick={onBack} className="flex-shrink-0 active:scale-95 transition-transform mr-3">
                    <ArrowLeft size={24} />
                </button>
                <h1 className="font-bold text-lg flex-1 text-center pr-6">Privacy</h1>
            </div>

            <div className="p-4 flex-1">
                <p className="text-gray-500 mb-6">Who can see this?</p>
                <div className="flex flex-col gap-6">
                    {options.map(option => (
                        <div 
                            key={option.label}
                            className="flex items-center justify-between"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                                     <option.icon size={20} className="text-gray-600" />
                                </div>
                                <span className="font-semibold text-gray-700">{option.label}</span>
                            </div>
                            <div 
                                className={`w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer ${selected === option.label ? 'border-black' : 'border-gray-300'}`}
                                onClick={() => setSelected(option.label)}
                            >
                                {selected === option.label && <div className="w-3 h-3 bg-black rounded-full"></div>}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="p-4 border-t border-gray-200">
                <button 
                className="w-full h-[40px] bg-black text-white rounded-lg font-normal text-lg active:scale-95 transition-transform"
                onClick={() => onDone(selected)}
                >
                Done
                </button>
            </div>
        </div>
    );
}
