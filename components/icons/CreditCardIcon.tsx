
import React from 'react';

export const CreditCardIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg 
        xmlns="http://www.w3.org/2000/svg" 
        fill="none" 
        viewBox="0 0 24 24" 
        strokeWidth={1.5} 
        stroke="currentColor" 
        {...props}
    >
        <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h6m-6 2.25h6M3 13.5h18M3 16.5h18" 
        />
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M2.25 18.75h19.5a2.25 2.25 0 002.25-2.25V9.75A2.25 2.25 0 0021.75 7.5H2.25A2.25 2.25 0 000 9.75v6.75a2.25 2.25 0 002.25 2.25z"
        />
    </svg>
);
