import { createContext } from 'react';

// Split into its own file so LanguageContext.jsx can export only the
// LanguageProvider component — mixing a non-component export with a
// component export in the same file breaks React Fast Refresh.
export const LanguageContext = createContext(undefined);
