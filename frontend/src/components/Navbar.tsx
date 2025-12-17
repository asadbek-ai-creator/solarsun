'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { logout, getUser } from '@/lib/auth';
import { useLanguage } from '@/context/LanguageContext';
import styles from './Navbar.module.css';

export default function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const { language, setLanguage, t } = useLanguage();
    const user = getUser();

    const navItems = [
        { path: '/dashboard', label: t('nav.dashboard'), icon: '📊' },
        { path: '/dashboard/clients', label: t('nav.clients'), icon: '👥' },
        { path: '/dashboard/inventory', label: t('nav.inventory'), icon: '📦' },
        { path: '/dashboard/brigades', label: t('nav.brigades'), icon: '👷' },
        { path: '/dashboard/reports', label: t('nav.reports'), icon: '📋' },
    ];

    const handleLogout = () => {
        logout();
    };

    return (
        <nav className={styles.navbar}>
            <div className={styles.container}>
                <div className={styles.brand}>
                    <Link href="/dashboard" className={styles.logo}>
                        <span className={styles.logoIcon}>☀️</span>
                        <span className={styles.logoText}>SolarMaster</span>
                    </Link>
                </div>

                {/* Desktop Menu */}
                <div className={styles.desktopMenu}>
                    <div className={styles.navLinks}>
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                href={item.path}
                                className={`${styles.navLink} ${pathname === item.path ? styles.active : ''}`}
                            >
                                <span className={styles.navIcon}>{item.icon}</span>
                                {item.label}
                            </Link>
                        ))}
                    </div>

                    <div className={styles.navActions}>
                        {/* Language Selector */}
                        <div className={styles.langSelector}>
                            <select
                                value={language}
                                onChange={(e) => setLanguage(e.target.value as any)}
                                className={styles.langSelect}
                            >
                                <option value="kaa">Karakalpak</option>
                                <option value="uz">O'zbek</option>
                                <option value="ru">Русский</option>
                                <option value="en">English</option>
                            </select>
                        </div>

                        {/* User Menu */}
                        <div className={styles.userMenu}>
                            <span className={styles.userName}>{user?.name || 'User'}</span>
                            <button onClick={handleLogout} className={styles.logoutBtn}>
                                {t('logout')}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Menu Button */}
                <button
                    className={styles.mobileMenuBtn}
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    aria-label="Toggle menu"
                >
                    {isMenuOpen ? '✕' : '☰'}
                </button>
            </div>

            {/* Mobile Menu */}
            {isMenuOpen && (
                <div className={styles.mobileMenu}>
                    <div className={styles.mobileNavLinks}>
                        {navItems.map((item) => (
                            <Link
                                key={item.path}
                                href={item.path}
                                className={`${styles.mobileNavLink} ${pathname === item.path ? styles.active : ''}`}
                                onClick={() => setIsMenuOpen(false)}
                            >
                                <span className={styles.navIcon}>{item.icon}</span>
                                {item.label}
                            </Link>
                        ))}
                    </div>

                    <div className={styles.mobileDivider}></div>

                    <div className={styles.mobileActions}>
                        <select
                            value={language}
                            onChange={(e) => setLanguage(e.target.value as any)}
                            className={styles.langSelect}
                        >
                            <option value="kaa">Karakalpak</option>
                            <option value="uz">O'zbek</option>
                            <option value="ru">Русский</option>
                            <option value="en">English</option>
                        </select>

                        <button onClick={handleLogout} className="btn btn-error w-full mt-md">
                            {t('logout')}
                        </button>
                    </div>
                </div>
            )}
        </nav>
    );
}
