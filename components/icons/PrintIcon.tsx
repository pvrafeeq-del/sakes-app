
import React from 'react';

export const PrintIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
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
            d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6 18.25M3.75 12h16.5m-16.5 0a4.5 4.5 0 01-1.82-8.775 4.5 4.5 0 019.743-1.043 4.5 4.5 0 011.82 8.775m0 0v3.375c0 .621.504 1.125 1.125 1.125h2.25c.621 0 1.125-.504 1.125-1.125v-3.375M6.75 16.5h.75m.75 0h.75m.75 0h.75m2.25 0h.75m.75 0h.75m.75 0h.75M6.75 13.5h.75m.75 0h.75m.75 0h.75m2.25 0h.75m.75 0h.75m.75 0h.75" 
        />
    </svg>
);
