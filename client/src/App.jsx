import { AuthProvider } from './context/AuthContext';
import AppRoutes from './routes';
import { ConfirmProvider } from './components/ConfirmModal';

function App() {
    return (
        <AuthProvider>
            <ConfirmProvider>
                <AppRoutes />
            </ConfirmProvider>
        </AuthProvider>
    );
}

export default App;
