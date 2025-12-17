'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import commonKaa from '../locales/kaa/common.json';
import commonUz from '../locales/uz/common.json';
import commonRu from '../locales/ru/common.json';
import commonEn from '../locales/en/common.json';

type Locale = 'kaa' | 'uz' | 'ru' | 'en';
type Translations = typeof commonKaa;

interface LanguageContextType {
    language: Locale;
    setLanguage: (lang: Locale) => void;
    t: (key: string) => string;
    tStatus: (status: string) => string;
}

const translations: Record<Locale, Translations> = {
    kaa: commonKaa,
    uz: commonUz,
    ru: commonRu,
    en: commonEn,
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
    const [language, setLanguage] = useState<Locale>('kaa');

    useEffect(() => {
        const savedLang = localStorage.getItem('language') as Locale;
        if (savedLang && translations[savedLang]) {
            setLanguage(savedLang);
        }
    }, []);

    const handleSetLanguage = (lang: Locale) => {
        setLanguage(lang);
        localStorage.setItem('language', lang);
    };

    // Support nested keys like "dashboard.title"
    const t = (key: string) => {
        const keys = key.split('.');
        let value: any = translations[language];

        for (const k of keys) {
            if (value && typeof value === 'object' && k in value) {
                value = value[k];
            } else {
                return key; // Return key if not found
            }
        }

        return typeof value === 'string' ? value : key;
    };

    // Map backend status values to translations
    const tStatus = (status: string) => {
        const statusKey = `status.${status}`;
        return t(statusKey);
    };

    return (
        <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t, tStatus }}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (context === undefined) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}
