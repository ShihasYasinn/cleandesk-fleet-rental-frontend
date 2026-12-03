import ToastProvider from './components/ToastProvider';
import AppRoutes from './routes/AppRoutes';
import { AuthProvider } from './store/authStore';
import WebSocketProvider from './store/WebSocketProvider';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <WebSocketProvider>
          <AppRoutes />
        </WebSocketProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
