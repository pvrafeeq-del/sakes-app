import React from 'react';

export const BarcodeIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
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
            d="M3.75 4.5A.75.75 0 014.5 3h15a.75.75 0 01.75.75v15a.75.75 0 01-.75.75h-15a.75.75 0 01-.75-.75v-15z" 
        />
        <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            d="M8.25 7.5h7.5M8.25 10.5h.75m-1.5 3h1.5m2.25-3h3.75m-3.75 3h.75m-1.5 3h1.5m2.25-3h.75m3-3h.75m-3 3h.75m1.5-3h.75m-3 3h.75m-1.5 3h.75M8.25 16.5h7.5" 
        />
    </svg>
);