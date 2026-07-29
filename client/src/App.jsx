import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import Chatbot from './components/Chatbot.jsx';
import Dashboard from './components/Dashboard.jsx';
import Telemetry from './components/Telemetry.jsx';
import LoadSimulator from './components/LoadSimulator.jsx';
import IoTController from './components/IoTController.jsx';
import { PortfolioProvider } from './context/PortfolioContext.jsx';
import { ChatProvider } from './context/ChatContext.jsx';

export default function App() {
  return (
    <PortfolioProvider>
      <ChatProvider>
        <div className="min-h-screen flex bg-ink-50">
          <Sidebar />
          <div className="flex-1 min-w-0 flex flex-col">
            <TopBar />
            <main className="flex-1 min-w-0">
              <Routes>
                <Route path="/"          element={<Dashboard />} />
                <Route path="/telemetry" element={<Telemetry />} />
                <Route path="/simulate"  element={<LoadSimulator />} />
                <Route path="/iot"       element={<IoTController />} />
              </Routes>
            </main>
          </div>
          <Chatbot />
        </div>
      </ChatProvider>
    </PortfolioProvider>
  );
}
