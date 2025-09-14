import React, { useState } from 'react';
import { User } from '../types';

interface PhoneAuthModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLogin: (user: User) => void;
}

const PhoneAuthModal: React.FC<PhoneAuthModalProps> = ({ isOpen, onClose, onLogin }) => {
    const [phoneNumber, setPhoneNumber] = useState('');
    const [otp, setOtp] = useState('');
    const [step, setStep] = useState(1); // 1 for phone number, 2 for OTP

    if (!isOpen) {
        return null;
    }

    const handlePhoneSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // In a real app, send phone number to backend to get OTP
        console.log(`Requesting OTP for ${phoneNumber}`);
        setStep(2);
    };
    
    const handleOtpSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // In a real app, verify OTP with backend and get user details
        console.log(`Verifying OTP ${otp} for ${phoneNumber}`);
        const mockUser: User = {
            id: `CUST-${phoneNumber.replace(/\D/g, '').slice(-6)}`,
            email: `${phoneNumber}@phone.local`,
            role: 'customer',
            phoneNumber: phoneNumber,
        };
        onLogin(mockUser);
        onClose(); // Close modal on successful login
    };

    return (
        <div
            className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center"
            onClick={onClose}
        >
            <div
                className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 md:p-8 w-11/12 max-w-md transform transition-all"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
                        Sign in with Phone
                    </h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-2xl">&times;</button>
                </div>

                {step === 1 && (
                    <form onSubmit={handlePhoneSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="phone" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                Phone Number
                            </label>
                            <input
                                type="tel"
                                id="phone"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm"
                                placeholder="e.g., +1 555-555-5555"
                                required
                            />
                        </div>
                        <button
                            type="submit"
                            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brand-secondary hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-secondary"
                        >
                            Send OTP
                        </button>
                    </form>
                )}
                
                {step === 2 && (
                    <form onSubmit={handleOtpSubmit} className="space-y-4">
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            Enter the 6-digit code sent to {phoneNumber}.
                        </p>
                        <div>
                            <label htmlFor="otp" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                One-Time Password (OTP)
                            </label>
                            <input
                                type="text"
                                id="otp"
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                className="mt-1 block w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-brand-secondary focus:border-brand-secondary sm:text-sm"
                                placeholder="123456"
                                required
                                maxLength={6}
                            />
                        </div>
                        <button
                            type="submit"
                            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brand-secondary hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-secondary"
                        >
                            Verify & Sign In
                        </button>
                        <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="w-full text-sm text-center text-brand-secondary hover:underline"
                        >
                            Change phone number
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default PhoneAuthModal;