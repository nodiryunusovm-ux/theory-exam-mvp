import { createContext } from 'react';

// Split into its own file so ThemeContext.jsx can export only the
// ThemeProvider component — mixing a non-component export with a
// component export in the same file breaks React Fast Refresh.
export const ThemeContext = createContext(undefined);
