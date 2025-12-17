'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated } from '@/lib/auth';
import Navbar from '@/components/Navbar';

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [authorized, setAuthorized] = useState(false);
    const router = useRouter();

    useEffect(() => {
        if (!isAuthenticated()) {
            router.push('/');
        } else {
            setAuthorized(true);
        }
    }, [router]);

    if (!authorized) {
        return null;
    }

    return (
        <div>
            <Navbar />
            <main style={{ padding: 'var(--spacing-xl)', minHeight: 'calc(100vh - 70px)' }}>
                <div className="container">
                    {children}
                </div>
            </main>
        </div>
    );
}
