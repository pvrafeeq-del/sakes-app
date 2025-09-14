import React, { useState, useEffect } from 'react';
import { login, signup, loginWithProvider } from '../services/authService';
import { User } from '../types';
import { GoogleIcon } from './icons/GoogleIcon';
import { PhoneIcon } from './icons/PhoneIcon';
import PhoneAuthModal from './PhoneAuthModal';

interface LoginProps {
  onLogin: (user: User) => void;
}

// Augment the window object for Google Identity Services
declare global {
    interface Window {
      google: any;
    }
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [tradeLicense, setTradeLicense] = useState('');
  const [trn, setTrn] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [shopAddress, setShopAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  
  const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup' && password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
    }

    setIsLoading(true);
    try {
      const user = mode === 'signin'
        ? await login(email, password)
        : await signup({ email, tradeLicense, trn, phoneNumber, shopAddress });
      onLogin(user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async (response: any) => {
    try {
        setIsLoading(true);
        // In a real app, you would send the credential to your backend for verification.
        // For this demo, we'll decode it on the client to get the email.
        const payload = JSON.parse(atob(response.credential.split('.')[1]));
        const user = await loginWithProvider(payload.email);
        onLogin(user);
    } catch (err: any) {
        setError("Google Sign-In failed. Please try again.");
    } finally {
        setIsLoading(false);
    }
  };

  useEffect(() => {
    if (GOOGLE_CLIENT_ID) {
        window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleGoogleSignIn,
        });
        window.google.accounts.id.renderButton(
            document.getElementById("google-signin-button"),
            { theme: "outline", size: "large", width: "368" }
        );
    } else {
        console.warn("GOOGLE_CLIENT_ID environment variable not set. Google Sign-In will be disabled.");
    }
  }, [GOOGLE_CLIENT_ID]);

  return (
    <>
      <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-900 p-4">
        <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-lg shadow-xl p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-slate-100">
              {mode === 'signin' ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-2">
              {mode === 'signin' ? 'Sign in to access the AI Sales Assistant' : 'Sign up to start creating orders'}
            </p>
          </div>
          
          <div className="flex border-b border-slate-200 dark:border-slate-700 mb-6">
              <button onClick={() => setMode('signin')} className={`w-1/2 py-3 text-sm font-medium transition-colors ${mode === 'signin' ? 'border-b-2 border-brand-secondary text-brand-secondary' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>Sign In</button>
              <button onClick={() => setMode('signup')} className={`w-1/2 py-3 text-sm font-medium transition-colors ${mode === 'signup' ? 'border-b-2 border-brand-secondary text-brand-secondary' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>Sign Up</button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Email Address</label>
              <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm" />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
              <input type="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm" />
            </div>
            
            {mode === 'signup' && (
              <>
                <div>
                  <label htmlFor="confirm-password" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Re-enter Password</label>
                  <input type="password" id="confirm-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required placeholder="••••••••" className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm" />
                </div>
                <div>
                  <label htmlFor="phoneNumber" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Phone Number</label>
                  <input type="tel" id="phoneNumber" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm" />
                </div>
                <div>
                  <label htmlFor="shopAddress" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Shop Address</label>
                  <textarea id="shopAddress" value={shopAddress} onChange={(e) => setShopAddress(e.target.value)} required rows={3} className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm"></textarea>
                </div>
                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="tradeLicense" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Trade License #</label>
                      <input type="text" id="tradeLicense" value={tradeLicense} onChange={(e) => setTradeLicense(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm" />
                    </div>
                    <div>
                      <label htmlFor="trn" className="block text-sm font-medium text-slate-700 dark:text-slate-300">TRN</label>
                      <input type="text" id="trn" value={trn} onChange={(e) => setTrn(e.target.value)} required className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm" />
                    </div>
                </div>
              </>
            )}

            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            <button type="submit" disabled={isLoading} className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brand-secondary hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-secondary disabled:bg-slate-400">
              {isLoading ? 'Processing...' : (mode === 'signin' ? 'Sign In' : 'Sign Up')}
            </button>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-300 dark:border-slate-600" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400">Or continue with</span>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-3 items-center">
                <div id="google-signin-button"></div>
                {!GOOGLE_CLIENT_ID && <p className="text-xs text-amber-600 dark:text-amber-400 text-center px-4">Google Sign-In is not configured. Please set the GOOGLE_CLIENT_ID environment variable.</p>}
                <button onClick={() => setIsPhoneModalOpen(true)} className="w-full max-w-[368px] flex items-center justify-center gap-3 py-2 px-4 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700">
                    <PhoneIcon className="w-5 h-5" />
                    <span className="flex-grow text-center">Sign in with Phone</span>
                </button>
            </div>
          </div>
        </div>
      </div>
      <PhoneAuthModal isOpen={isPhoneModalOpen} onClose={() => setIsPhoneModalOpen(false)} onLogin={onLogin} />
    </>
  );
};

export default Login;