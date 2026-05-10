import React, { useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth, db } from "../lib/firebase";
import { ref, set } from "firebase/database";
import './create.css';
import NameInput from './name-input';
import DOBInput from './dob-input';
import GenderInput from './gender-input';
import EmailInput from './email-input';
import MobileInput from './mobile-input';
import PasswordInput from './password-input';
import ConfirmationModal from './confirmation';
import Agree from './agree';

interface CreateProps {
  onBack: () => void;
  onAccountCreated: (emailOrMobile: string, pass: string) => void;
}

export default function Create({ onBack, onAccountCreated }: CreateProps) {
  const [step, setStep] = useState<'onboarding' | 'name' | 'dob' | 'gender' | 'email' | 'mobile' | 'password' | 'agree'>('onboarding');
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  
  // Lifted state
  const [firstName, setFirstName] = useState('');
  const [surname, setSurname] = useState('');
  const [day, setDay] = useState(25);
  const [month, setMonth] = useState(4); // May is 4
  const [year, setYear] = useState(2000);
  const [gender, setGender] = useState<'female' | 'male' | 'custom' | null>(null);
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [duplicateError, setDuplicateError] = useState<string | null>(null);

  const sharedProps = {
    firstName, setFirstName,
    surname, setSurname,
    day, setDay,
    month, setMonth,
    year, setYear,
    gender, setGender,
    email, setEmail: (val: string) => { setEmail(val); setDuplicateError(null); },
    mobile, setMobile: (val: string) => { setMobile(val); setDuplicateError(null); },
    password, setPassword
  };

  const handleBackAction = () => {
    setIsConfirmationOpen(true);
  };

  const handleStopCreating = () => {
    setIsConfirmationOpen(false);
    setTimeout(() => {
      onBack();
    }, 250);
  };

  return (
    <>
      <ConfirmationModal 
        isOpen={isConfirmationOpen} 
        onContinue={() => setIsConfirmationOpen(false)} 
        onStop={handleStopCreating} 
      />

      {step === 'onboarding' && (
        <div className="create-container">
          <div className="w-full flex flex-row items-center mb-6 px-2">
            <button onClick={handleBackAction} className="p-2">
              <ChevronLeft size={24} className="text-[#C0C0C0]" />
            </button>
          </div>
          <h1 className="text-2xl font-bold px-4 mb-6 self-start w-full">Join ChatF57</h1>
          
          <img 
            src="https://www.econlib.org/wp-content/uploads/2020/04/Black-market-2-Depositphotos_347833605_s-2019.jpg"
            alt="Onboarding"
            className="w-[375px] h-[200px] object-cover rounded-lg mb-6"
            referrerPolicy="no-referrer"
          />
          
          <p className="w-[345px] text-center text-sm text-[#C0C0C0] mb-6">
            Create an account to connect with friends and communities of people who share your interests.
          </p>

          <button
            type="button"
            className="w-[345px] bg-[#333333] text-[#C0C0C0] py-3 h-[47px] rounded-full  transition duration-200"
            onClick={() => setStep('name')}
          >
            Create new account
          </button>
        </div>
      )}

      {step === 'name' && (
        <NameInput {...sharedProps} onBack={() => setStep('onboarding')} onNext={() => setStep('dob')} />
      )}
      
      {step === 'dob' && (
        <DOBInput {...sharedProps} onBack={() => setStep('name')} onNext={() => setStep('gender')} />
      )}
      
      {step === 'gender' && (
        <GenderInput {...sharedProps} onBack={() => setStep('dob')} onNext={() => setStep('email')} />
      )}

      {step === 'email' && (
        <EmailInput 
          {...sharedProps}
          authError={duplicateError}
          onBack={() => { setDuplicateError(null); setStep('gender'); }}
          onNext={() => { setDuplicateError(null); setStep('password'); }}
          onSwitchToMobile={() => { setDuplicateError(null); setStep('mobile'); }}
        />
      )}

      {step === 'mobile' && (
         <MobileInput
          {...sharedProps}
          authError={duplicateError}
          onBack={() => { setDuplicateError(null); setStep('gender'); }}
          onNext={() => { setDuplicateError(null); setStep('password'); }}
          onSwitchToEmail={() => { setDuplicateError(null); setStep('email'); }}
         />
      )}

      {step === 'password' && (
        <PasswordInput {...sharedProps} onBack={() => setStep(mobile ? 'mobile' : 'email')} onNext={() => setStep('agree')} />
      )}

      {step === 'agree' && (
        <Agree 
          onBack={() => setStep('password')} 
          onAgree={async () => {
            const firebaseEmail = email || `${mobile}@citizenx.com`;
            
            try {
              const userCredential = await createUserWithEmailAndPassword(auth, firebaseEmail, password);
              const user = userCredential.user;
              await updateProfile(user, { displayName: `${firstName.trim()} ${surname.trim()}` });
              
              await set(ref(db, 'users/' + user.uid), {
                name: `${firstName.trim()} ${surname.trim()}`,
                email: firebaseEmail,
                gender: gender,
                dob: `${day}/${month}/${year}`
              });

              document.cookie = "session=true; path=/;";
              
              const keysToClear = ["profilePic", "coverPic", "profileBio", "profileWorks", "profileSchools", "profileColleges", "profileCities", "profileHometowns", "profileRelationship"];
              keysToClear.forEach(k => localStorage.removeItem(k));
              
              localStorage.setItem('profileName', `${firstName.trim()} ${surname.trim()}`);
              localStorage.setItem('uid', user.uid);
              onAccountCreated(firebaseEmail, password);
            } catch (error: any) {
               console.error(error);
               if (error.code === 'auth/email-already-in-use') {
                 setDuplicateError(`An account with this ${email ? 'email' : 'mobile number'} already exists.`);
               } else if (error.code === 'auth/network-request-failed') {
                 setDuplicateError('Network error. Please check your internet connection.');
               } else {
                 setDuplicateError(error.message);
               }
               setStep(email ? 'email' : 'mobile');
            }
          }} 
        />
      )}
    </>
  );
}
