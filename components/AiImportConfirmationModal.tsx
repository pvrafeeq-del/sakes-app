import React, { useState } from 'react';
import AiReviewModal from './AiReviewModal';
import * as geminiService from '../services/geminiService';
import { ImportMode, InventoryItem } from '../types';
import AlertModal from './AlertModal';

interface AiImportConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (mode: ImportMode, items: InventoryItem[]) => void;
}

const AiImportConfirmationModal: React.FC<AiImportConfirmationModalProps> = ({ isOpen, onClose, onConfirm }) => {
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isReviewing, setIsReviewing] = useState(false);
    const [aiProducts, setAiProducts] = useState<InventoryItem[]>([]);
    const [alertInfo, setAlertInfo] = useState<{ title: string; message: string } | null>(null);

    const handleProcessClick = async () => {
        if (!inputText.trim()) {
            setAlertInfo({ title: "Input Required", message: "Please paste some text to process." });
            return;
        }
        setIsLoading(true);
        try {
            const products = await geminiService.processInventoryFromText(inputText);
            if (products && products.length > 0) {
                setAiProducts(products);
                setIsReviewing(true);
            } else {
                setAlertInfo({ title: "No Products Found", message: "The AI could not find any products in the text. Please try again with a clearer list." });
            }
        } catch (e: any) {
            setAlertInfo({ title: "AI Processing Error", message: `An error occurred while processing your request:\n\n${e.message}` });
        } finally {
            setIsLoading(false);
        }
    };

    const handleReviewConfirm = (mode: ImportMode, items: InventoryItem[]) => {
        onConfirm(mode, items);
        handleClose();
    };

    const handleClose = () => {
        setInputText('');
        setIsLoading(false);
        setIsReviewing(false);
        setAiProducts([]);
        onClose();
    }
    
    if (!isOpen) return null;

    if (isReviewing) {
        return (
            <AiReviewModal
                isOpen={true}
                onClose={() => setIsReviewing(false)}
                onConfirm={handleReviewConfirm}
                products={aiProducts}
            />
        )
    }

    return (
        <>
            <div className="fixed inset-0 bg-black/60 z-50 flex justify-center items-center p-4" onClick={handleClose}>
                <div className="bg-white dark:bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
                    <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100 mb-4">
                        AI-Powered Inventory Import
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                        Paste an unstructured list of your products below (e.g., from an email, document, or a simple text list). The AI will attempt to extract them into a structured format for you to review.
                    </p>
                    <textarea
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        rows={10}
                        className="w-full p-3 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 focus:ring-2 focus:ring-brand-secondary"
                        placeholder={"Example:\n- 1 dozen chocolate chip cookies, AED 24.99, 50 available\n- Cold Brew Coffee Concentrate (32oz), 19.99, 25 in stock\n- etc..."}
                        disabled={isLoading}
                    />
                    <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={handleClose} disabled={isLoading} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 font-medium disabled:opacity-50">Cancel</button>
                        <button type="button" onClick={handleProcessClick} disabled={isLoading || !inputText.trim()} className="min-w-[150px] px-6 py-2 bg-purple-600 text-white font-semibold rounded-lg shadow-md hover:bg-purple-700 transition disabled:bg-slate-400 disabled:cursor-not-allowed">
                            {isLoading ? <div className="flex justify-center items-center"><svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>Processing...</div> : 'Process with AI'}
                        </button>
                    </div>
                </div>
            </div>
            <AlertModal
                isOpen={!!alertInfo}
                onClose={() => setAlertInfo(null)}
                title={alertInfo?.title || ''}
                message={alertInfo?.message || ''}
            />
        </>
    );
};

export default AiImportConfirmationModal;