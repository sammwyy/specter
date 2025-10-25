import React from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

import TitleBar from '../components/global/TitleBar';

const MainLayout: React.FC = () => {
    const location = useLocation()
    const navigate = useNavigate()

    const tabs = [
        { path: '/logger', label: 'Logger' },
        { path: '/interceptor', label: 'Interceptor' },
        { path: '/repeater', label: 'Repeater' },
        { path: '/proxy', label: 'Proxy' }
    ]

    return (
        <div className="h-screen bg-background text-foreground flex flex-col">
            <TitleBar />

            {/* Navigation Tabs */}
            <div className="flex border-b border-border bg-card">
                {tabs.map((tab) => (
                    <button
                        key={tab.path}
                        onClick={() => navigate(tab.path)}
                        className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${location.pathname === tab.path
                            ? 'border-accent text-accent bg-accent/5'
                            : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50'
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <main className="flex-1 overflow-hidden bg-card">
                <Outlet />
            </main>
        </div>
    );
}

export default MainLayout;
