import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

import MainLayout from './layouts/MainLayout';

import LoggerView from './views/LoggerView';
import ProxyView from './views/ProxyView';
import InterceptorView from './views/InterceptorView';
import RepeaterView from './views/RepeaterView';

const AppRouter: React.FC = () => {
    return (
        <Routes>
            <Route path="/" element={<MainLayout />}>
                <Route index element={<Navigate to="/logger" replace />} />

                <Route path="logger" element={<LoggerView />} />
                <Route path="interceptor" element={<InterceptorView />} />
                <Route path="proxy" element={<ProxyView />} />
                <Route path="repeater" element={<RepeaterView />} />
            </Route>
        </Routes>
    );
};

export default AppRouter;
