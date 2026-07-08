import { createContext } from 'react';

// Split into its own file (rather than living in AuthContext.jsx) so that
// file can export only the AuthProvider component — mixing a non-component
// export with a component export in the same file breaks React Fast Refresh.
export const AuthContext = createContext(undefined);
