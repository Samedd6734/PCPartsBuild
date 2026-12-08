'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import { api } from '@/lib/api';
import { useStoredValue } from '@/lib/useStoredValue';

const PART_FIELDS = [
    { key: 'cpuName', tr: 'İşlemci', en: 'CPU' },
    { key: 'motherboardName', tr: 'Anakart', en: 'Motherboard' },
    { key: 'ramName', tr: 'Bellek', en: 'Memory' },
    { key: 'gpuName', tr: 'Ekran Kartı', en: 'Graphics Card' },
    { key: 'storageName', tr: 'Depolama', en: 'Storage' },
    { key: 'caseName', tr: 'Kasa', en: 'Case' },
    { key: 'psuName', tr: 'Güç Kaynağı', en: 'Power Supply' },
    { key: 'coolerName', tr: 'Soğutucu', en: 'Cooler' }
];

const isMissingPart = (value) => !value || /seçilmedi|bulunamadı|not selected|not found/i.test(value);

export default function SavedBuildsPage() {
    const lang = useStoredValue('lang', 'tr');
    const userId = useStoredValue('userId', '');
    const [builds, setBuilds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [deletingId, setDeletingId] = useState(null);

    const tr = lang === 'tr';

    const loadBuilds = useCallback(async () => {
        if (!userId) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await api.get(`builds/${userId}`);
            if (!response.ok) throw new Error('request failed');
            const data = await response.json();
            setBuilds(Array.isArray(data) ? data : []);
        } catch {
            setError(tr ? 'Kayıtlı sistemler yüklenemedi.' : 'Saved builds could not be loaded.');
        } finally {
            setLoading(false);
        }
    }, [userId, tr]);

    useEffect(() => {
        loadBuilds();
    }, [loadBuilds]);

    const handleDelete = async (build) => {
        const confirmation = await Swal.fire({
            title: tr ? 'Sistem silinsin mi?' : 'Delete this build?',
            text: build.buildName,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#374151',
            confirmButtonText: tr ? 'Sil' : 'Delete',
            cancelButtonText: tr ? 'Vazgeç' : 'Cancel',
            background: '#111c22',
            color: '#fff'
        });

        if (!confirmation.isConfirmed) return;

        setDeletingId(build.id);

        try {
            const response = await api.delete(`builds/${build.id}`);
            if (!response.ok) throw new Error('delete failed');

            setBuilds((prev) => prev.filter((item) => item.id !== build.id));

            Swal.fire({
                title: tr ? 'Silindi' : 'Deleted',
                text: tr ? 'Sistem kaydı kaldırıldı.' : 'The saved build was removed.',
                icon: 'success',
                background: '#111c22',
                color: '#fff',
                confirmButtonColor: '#16a3b2'
            });
        } catch {
            Swal.fire({
                title: tr ? 'Hata' : 'Error',
                text: tr ? 'Sistem silinemedi.' : 'The build could not be deleted.',
                icon: 'error',
                background: '#111c22',
                color: '#fff'
            });
        } finally {
            setDeletingId(null);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[320px]">
                <div className="h-10 w-10 border-4 border-[#16a3b2]/20 border-t-[#16a3b2] rounded-full animate-spin"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-[#111c22] rounded-2xl p-8 border border-white/5 text-center">
                <span className="material-symbols-outlined text-4xl text-red-400 mb-3">cloud_off</span>
                <p className="text-white/70 mb-5">{error}</p>
                <button
                    onClick={loadBuilds}
                    className="min-h-[44px] px-5 rounded-lg bg-[#16a3b2] text-white text-sm font-bold hover:brightness-110 active:scale-95 transition-all"
                >
                    {tr ? 'Tekrar Dene' : 'Try Again'}
                </button>
            </div>
        );
    }

    if (builds.length === 0) {
        return (
            <div className="bg-[#111c22] rounded-2xl p-8 border border-white/5 text-center">
                <span className="material-symbols-outlined text-5xl text-white/20 mb-3">computer</span>
                <h3 className="text-lg font-semibold text-white mb-2">
                    {tr ? 'Henüz kayıtlı sistemin yok' : 'No saved builds yet'}
                </h3>
                <p className="text-sm text-white/50 max-w-md mx-auto mb-6">
                    {tr
                        ? 'PC Toplama Sihirbazı’nda parçalarını seçip sistemini kaydettiğinde burada listelenir.'
                        : 'Pick your parts in the PC Build Wizard and save the build to see it here.'}
                </p>
                <Link
                    href="/pts"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#16a3b2] text-white text-sm font-bold hover:brightness-110 active:scale-95 transition-all"
                >
                    <span className="material-symbols-outlined text-lg">build</span>
                    {tr ? 'Sistem Topla' : 'Build a PC'}
                </Link>
            </div>
        );
    }

    return (
        <div className="space-y-4 sm:space-y-5">
            {builds.map((build) => {
                const parts = PART_FIELDS
                    .map((field) => ({ ...field, value: build[field.key] }))
                    .filter((field) => !isMissingPart(field.value));
                const image = build.cpuImage || build.gpuImage || build.caseImage;
                const isDeleting = deletingId === build.id;

                return (
                    <article
                        key={build.id}
                        className="bg-[#111c22] rounded-2xl border border-white/5 overflow-hidden"
                    >
                        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 border-b border-white/5">
                            <div className="w-14 h-14 rounded-xl bg-black/25 border border-white/5 flex items-center justify-center shrink-0 overflow-hidden">
                                {image ? (
                                    <img src={image} alt="" className="w-full h-full object-contain p-1.5" />
                                ) : (
                                    <span className="material-symbols-outlined text-[#16a3b2] text-2xl">computer</span>
                                )}
                            </div>

                            <div className="flex-grow min-w-0">
                                <h3 className="text-base sm:text-lg font-semibold text-white truncate">
                                    {build.buildName || (tr ? 'İsimsiz Sistem' : 'Untitled Build')}
                                </h3>
                                <p className="text-xs text-white/40 mt-1">
                                    {build.createdAt
                                        ? new Date(build.createdAt).toLocaleDateString(tr ? 'tr-TR' : 'en-US', {
                                            day: '2-digit',
                                            month: 'long',
                                            year: 'numeric'
                                        })
                                        : ''}
                                </p>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                <span className="text-lg font-bold text-[#16a3b2] whitespace-nowrap">
                                    {(build.totalPrice || 0).toLocaleString(tr ? 'tr-TR' : 'en-US')} TL
                                </span>
                                <button
                                    onClick={() => handleDelete(build)}
                                    disabled={isDeleting}
                                    aria-label={tr ? 'Sistemi sil' : 'Delete build'}
                                    className="w-10 h-10 rounded-lg border border-red-500/20 bg-red-500/10 text-red-400 flex items-center justify-center hover:bg-red-500/20 active:scale-95 transition-all disabled:opacity-50"
                                >
                                    {isDeleting ? (
                                        <span className="h-4 w-4 border-2 border-red-300/30 border-t-red-300 rounded-full animate-spin" />
                                    ) : (
                                        <span className="material-symbols-outlined text-xl">delete</span>
                                    )}
                                </button>
                            </div>
                        </div>

                        {parts.length > 0 ? (
                            <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {parts.map((part) => (
                                    <div key={part.key} className="flex flex-col gap-0.5 rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2">
                                        <span className="text-[10px] font-bold text-white/35">
                                            {tr ? part.tr : part.en}
                                        </span>
                                        <span className="text-xs sm:text-sm text-white/80 truncate">
                                            {part.value}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-5 sm:p-6 text-sm text-white/40">
                                {tr ? 'Bu sistemde kayıtlı parça bilgisi yok.' : 'No component details were saved for this build.'}
                            </div>
                        )}
                    </article>
                );
            })}
        </div>
    );
}
