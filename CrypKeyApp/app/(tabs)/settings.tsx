import React from 'react';
import { SettingsScreen } from '../../components/screens/SettingsScreen';
import { useAuth } from '../../context/AuthContext';
import { useCategories } from '../../hooks/useCategories';

export default function SettingsTab() {
    const { categories, restoreCategories } = useCategories();
    const { isAuthenticated, setIsAuthenticated } = useAuth();

    const handleRestoreData = async (restoredCategories: any[]) => {
        await restoreCategories(restoredCategories);
        setIsAuthenticated(true);
    };

    return (
        <SettingsScreen
            onBack={() => { }} // No back button needed in tab
            categories={categories}
            onRestoreData={handleRestoreData}
            isAuthenticated={isAuthenticated}
        />
    );
}
