import React, { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Briefcase, Edit2, GraduationCap, Home, MapPin, Heart } from 'lucide-react';

export default function EditDetails({ onBack, onNavigateToSearchWork, onEditWork, onNavigateToSearchSchool, onNavigateToSearchCollege, onEditSchool, onEditCollege, onNavigateToSearchCity, onNavigateToSearchHometown, onEditCity, onEditHometown, onNavigateToRelationship, onEditRelationship, animate = true }: { onBack: () => void, onNavigateToSearchWork: () => void, onEditWork: (id: string) => void, onNavigateToSearchSchool: () => void, onNavigateToSearchCollege: () => void, onEditSchool: (id: string) => void, onEditCollege: (id: string) => void, onNavigateToSearchCity: () => void, onNavigateToSearchHometown: () => void, onEditCity: (id: string) => void, onEditHometown: (id: string) => void, onNavigateToRelationship: () => void, onEditRelationship: (id: string) => void, animate?: boolean }) {
  const [loading, setLoading] = useState(animate);
  const [works, setWorks] = useState<any[]>([]);
  const [schools, setSchools] = useState<any[]>([]);
  const [colleges, setColleges] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [hometowns, setHometowns] = useState<any[]>([]);
  const [relationships, setRelationships] = useState<any[]>([]);

  useEffect(() => {
    setWorks(JSON.parse(localStorage.getItem('profileWorks') || '[]'));
    setSchools(JSON.parse(localStorage.getItem('profileSchools') || '[]'));
    setColleges(JSON.parse(localStorage.getItem('profileColleges') || '[]'));
    setCities(JSON.parse(localStorage.getItem('profileCities') || '[]'));
    setHometowns(JSON.parse(localStorage.getItem('profileHometowns') || '[]'));
    setRelationships(JSON.parse(localStorage.getItem('profileRelationship') || '[]'));
    let timer: any;
    if (animate) {
        timer = setTimeout(() => setLoading(false), 1500);
    }
    return () => {
        if (timer) clearTimeout(timer);
    };
  }, [animate]);

  if (loading) {
    return (
      <div className="bg-white min-h-screen">
        <style>{`
          @keyframes progress-bar {
            0% { width: 0%; }
            20% { width: 15%; }
            40% { width: 35%; }
            60% { width: 75%; }
            80% { width: 85%; }
            100% { width: 100%; }
          }
          .animate-progress-bar {
            animation: progress-bar 1.5s ease-out forwards;
          }
        `}</style>
        <div className="fixed top-0 left-0 w-full h-1 bg-gray-200 z-50">
          <div className="h-full bg-black animate-progress-bar"></div>
        </div>
        <div className="animate-pulse p-4">
          <div className="h-10 w-full bg-gray-200 rounded mb-4"></div>
          <div className="h-10 w-full bg-gray-200 rounded mb-4"></div>
          <div className="h-10 w-full bg-gray-200 rounded mb-4"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 h-[100dvh] flex flex-col overflow-hidden">
      {/* Top Bar */}
      <div className="sticky top-0 bg-white p-3 flex items-center z-40 border-b border-gray-200">
        <button onClick={onBack} className="flex-shrink-0 active:scale-95 transition-transform">
          <ArrowLeft size={24} />
        </button>
        <h1 className="font-bold text-lg flex-1 text-center pr-6">Edit details</h1>
      </div>

      <div className="p-4 flex-1 bg-white overflow-y-auto [&::-webkit-scrollbar]:hidden">
        <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
                <Briefcase size={24} className="text-black" />
                <h3 className="font-bold text-lg">WORK</h3>
            </div>
            
            {works.map((work) => (
                <div key={work.id} className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4">
                        <div className="w-5 h-5 mt-1 rounded-full border border-gray-400 flex items-center justify-center flex-shrink-0">
                            <div className="w-2.5 h-2.5 bg-gray-400 rounded-full"></div>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-gray-800">{work.position || 'Works'} at {work.name}</span>
                            <span className="text-sm text-gray-500">Public</span>
                        </div>
                    </div>
                    <button className="active:scale-95 transition-transform" onClick={() => onEditWork(work.id)}>
                        <Edit2 size={20} className="text-gray-600" />
                    </button>
                </div>
            ))}

            <button className="w-full bg-transparent text-black py-2 font-semibold active:scale-95 transition-transform flex items-center gap-2" onClick={onNavigateToSearchWork}>
                <Plus size={24} className="text-black" /> <span className="text-black text-lg">Add work</span>
            </button>
        </div>
        <div className="border-b border-gray-200 my-4"></div>

        <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
                <GraduationCap size={24} className="text-black" />
                <h3 className="font-bold text-lg">EDUCATION</h3>
            </div>
            {schools.map((school) => (
                <div key={school.id} className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4">
                        <div className="w-5 h-5 mt-1 rounded-full border border-gray-400 flex items-center justify-center flex-shrink-0">
                            <div className="w-2.5 h-2.5 bg-gray-400 rounded-full"></div>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-gray-800">{school.isGraduated ? 'Went to ' : 'Studies at '}{school.name}</span>
                            <span className="text-sm text-gray-500">Public</span>
                        </div>
                    </div>
                    <button className="active:scale-95 transition-transform" onClick={() => onEditSchool(school.id)}>
                        <Edit2 size={20} className="text-gray-600" />
                    </button>
                </div>
            ))}
            {colleges.map((college) => (
                <div key={college.id} className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4">
                        <div className="w-5 h-5 mt-1 rounded-full border border-gray-400 flex items-center justify-center flex-shrink-0">
                            <div className="w-2.5 h-2.5 bg-gray-400 rounded-full"></div>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-gray-800">{college.isGraduated ? 'Studied at ' : 'Studies at '}{college.name}</span>
                            <span className="text-sm text-gray-500">Public</span>
                        </div>
                    </div>
                    <button className="active:scale-95 transition-transform" onClick={() => onEditCollege(college.id)}>
                        <Edit2 size={20} className="text-gray-600" />
                    </button>
                </div>
            ))}
            <div className="flex flex-col gap-4">
                {schools.length === 0 && (
                    <button className="w-full bg-transparent text-black font-semibold active:scale-95 transition-transform flex items-center gap-2" onClick={onNavigateToSearchSchool}>
                        <Plus size={28} className="text-black" /> <span className="text-black text-lg">Add high school</span>
                    </button>
                )}
                {colleges.length === 0 && (
                    <button className="w-full bg-transparent text-black font-semibold active:scale-95 transition-transform flex items-center gap-2" onClick={onNavigateToSearchCollege}>
                        <Plus size={28} className="text-black" /> <span className="text-black text-lg">Add college</span>
                    </button>
                )}
            </div>
        </div>
        <div className="border-b border-gray-200 my-4"></div>

        <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
                <Home size={24} className="text-black" />
                <h3 className="font-bold text-lg">CURRENT CITY</h3>
            </div>
            {cities.map((city) => (
                <div key={city.id} className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4">
                        <div className="w-5 h-5 mt-1 rounded-full border border-gray-400 flex items-center justify-center flex-shrink-0">
                            <div className="w-2.5 h-2.5 bg-gray-400 rounded-full"></div>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-gray-800">Lives in {city.name}</span>
                            <span className="text-sm text-gray-500">Public</span>
                        </div>
                    </div>
                    <button className="active:scale-95 transition-transform" onClick={() => onEditCity(city.id)}>
                        <Edit2 size={20} className="text-gray-600" />
                    </button>
                </div>
            ))}
            {cities.length === 0 && (
                <button className="w-full bg-transparent text-black font-semibold active:scale-95 transition-transform flex items-center gap-2" onClick={onNavigateToSearchCity}>
                    <Plus size={28} className="text-black" /> <span className="text-black text-lg">Add current city</span>
                </button>
            )}
        </div>
        <div className="border-b border-gray-200 my-4"></div>

        <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
                <MapPin size={24} className="text-black" />
                <h3 className="font-bold text-lg">HOMETOWN</h3>
            </div>
            {hometowns.map((ht) => (
                <div key={ht.id} className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4">
                        <div className="w-5 h-5 mt-1 rounded-full border border-gray-400 flex items-center justify-center flex-shrink-0">
                            <div className="w-2.5 h-2.5 bg-gray-400 rounded-full"></div>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-gray-800">From {ht.name}</span>
                            <span className="text-sm text-gray-500">Public</span>
                        </div>
                    </div>
                    <button className="active:scale-95 transition-transform" onClick={() => onEditHometown(ht.id)}>
                        <Edit2 size={20} className="text-gray-600" />
                    </button>
                </div>
            ))}
            {hometowns.length === 0 && (
                <button className="w-full bg-transparent text-black font-semibold active:scale-95 transition-transform flex items-center gap-2" onClick={onNavigateToSearchHometown}>
                    <Plus size={28} className="text-black" /> <span className="text-black text-lg">Add Home Town</span>
                </button>
            )}
        </div>
        <div className="border-b border-gray-200 my-4"></div>

        <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
                <Heart size={24} className="text-black" />
                <h3 className="font-bold text-lg">RELATIONSHIP</h3>
            </div>
            {relationships.map((rel) => (
                <div key={rel.id} className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-4">
                        <div className="w-5 h-5 mt-1 rounded-full border border-gray-400 flex items-center justify-center flex-shrink-0">
                            <div className="w-2.5 h-2.5 bg-gray-400 rounded-full"></div>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-gray-800">{rel.name}</span>
                            <span className="text-sm text-gray-500">Public</span>
                        </div>
                    </div>
                    <button className="active:scale-95 transition-transform" onClick={() => onEditRelationship(rel.id)}>
                        <Edit2 size={20} className="text-gray-600" />
                    </button>
                </div>
            ))}
            {relationships.length === 0 && (
                <button className="w-full bg-transparent text-black font-semibold active:scale-95 transition-transform flex items-center gap-2" onClick={onNavigateToRelationship}>
                    <Plus size={28} className="text-black" /> <span className="text-black text-lg">Add Relationship Status</span>
                </button>
            )}
        </div>
      </div>

      <div className="p-4 bg-white mt-auto border-t border-gray-200">
        <button 
          className="w-full bg-black text-white py-3 rounded-lg font-bold text-lg active:scale-95 transition-transform"
          onClick={onBack}
        >
          Save
        </button>
      </div>
    </div>
  );
}
