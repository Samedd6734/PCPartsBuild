'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Swal from 'sweetalert2';
import { api } from '@/lib/api';
import { useStoredValue } from '@/lib/useStoredValue';

const TYPE_LABELS = {
    cpu: { tr: 'İşlemci', en: 'CPU', icon: 'memory' },
    motherboard: { tr: 'Anakart', en: 'Motherboard', icon: 'developer_board' },
    ram: { tr: 'Bellek', en: 'Memory', icon: 'straighten' },
    gpu: { tr: 'Ekran Kartı', en: 'Graphics Card', icon: 'videogame_asset' },
    storage: { tr: 'Depolama', en: 'Storage', icon: 'sd_storage' },
    case: { tr: 'Kasa', en: 'Case', icon: 'computer' },
    psu: { tr: 'Güç Kaynağı', en: 'Power Supply', icon: 'power' },
    cooler: { tr: 'Soğutucu', en: 'Cooler', icon: 'mode_fan' },
    cpucooler: { tr: 'Soğutucu', en: 'Cooler', icon: 'mode_fan' }
};

const CATEGORY_LINKS = {
    cpu: 'cpu',
    motherboard: 'motherboard',
    ram: 'ram',
    gpu: 'gpu',
    storage: 'storage',
    case: 'case',
    psu: 'psu',
    cooler: 'cpuCooler',
    cpucooler: 'cpuCooler'
};

export default function FavoritesPage() {
    const lang = useStoredValue('lang', 'tr');
    const userId = useStoredValue('userId', '');
    const [favorites, setFavorites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [removingId, setRemovingId] = useState(null);

    const tr = lang === 'tr';

    const loadFavorites = useCallback(async () => {
        if (!userId) {
            setLoading(false);
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await api.get(`favorites/${userId}`);
            if (!response.ok) throw new Error('request failed');
            const data = await response.json();
            setFavorites(Array.isArray(data) ? data : []);
        } catch {
            setError(tr ? 'Favoriler yüklenemedi.' : 'Favorites could not be loaded.');
        } finally {
            setLoading(false);
        }
    }, [userId, tr]);

    useEffect(() => {
        loadFavorites();
    }, [loadFavorites]);

    const handleRemove = async (favorite) => {
        const label = TYPE_LABELS[String(favorite.componentType).toLowerCase()];

        const confirmation = await Swal.fire({
            title: tr ? 'Favorilerden çıkarılsın mı?' : 'Remove from favorites?',
            text: `${favorite.brand || ''} ${favorite.name || ''}`.trim() || (label ? (tr ? label.tr : label.en) : ''),
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#374151',
            confirmButtonText: tr ? 'Çıkar' : 'Remove',
            cancelButtonText: tr ? 'Vazgeç' : 'Cancel',
            background: '#111c22',
            color: '#fff'
        });

        if (!confirmation.isConfirmed) return;

        setRemovingId(favorite.id);

        try {
            const response = await api.post('favorites/remove', {
                userId,
                componentType: favorite.componentType,
                componentId: favorite.componentId
            });

            if (!response.ok) throw new Error('remove failed');

            setFavorites((prev) => prev.filter((item) => item.id !== favorite.id));
        } catch {
            Swal.fire({
                title: tr ? 'Hata' : 'Error',
                text: tr ? 'Favori kaldırılamadı.' : 'The favorite could not be removed.',
                icon: 'error',
                background: '#111c22',
                color: '#fff'
            });
        } finally {
            setRemovingId(null);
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
                    onClick={loadFavorites}
                    className="min-h-[44px] px-5 rounded-lg bg-[#16a3b2] text-white text-sm font-bold hover:brightness-110 active:scale-95 transition-all"
                >
                    {tr ? 'Tekrar Dene' : 'Try Again'}
                </button>
            </div>
        );
    }

    if (favorites.length === 0) {
        return (
            <div className="bg-[#111c22] rounded-2xl p-8 border border-white/5 text-center">
                <span className="material-symbols-outlined text-5xl text-white/20 mb-3">favorite</span>
                <h3 className="text-lg font-semibold text-white mb-2">
                    {tr ? 'Favori listen boş' : 'Your favorites list is empty'}
                </h3>
                <p className="text-sm text-white/50 max-w-md mx-auto mb-6">
                    {tr
                        ? 'Parça listelerinde beğendiğin bileşenleri favorilerine ekleyerek buradan hızlıca ulaşabilirsin.'
                        : 'Add components you like to your favorites from the parts lists and find them here quickly.'}
                </p>
                <Link
                    href="/pts"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#16a3b2] text-white text-sm font-bold hover:brightness-110 active:scale-95 transition-all"
                >
                    <span className="material-symbols-outlined text-lg">search</span>
                    {tr ? 'Parçalara Göz At' : 'Browse Parts'}
                </Link>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
            {favorites.map((favorite) => {
                const typeKey = String(favorite.componentType).toLowerCase();
                const type = TYPE_LABELS[typeKey];
                const category = CATEGORY_LINKS[typeKey];
                const isRemoving = removingId === favorite.id;

                return (
                    <article
                        key={favorite.id}
                        className="bg-[#111c22] rounded-2xl border border-white/5 p-5 flex flex-col gap-4"
                    >
                        <div className="flex items-start gap-4">
                            <div className="w-16 h-16 rounded-xl bg-black/25 border border-white/5 flex items-center justify-center shrink-0 overflow-hidden">
                                {favorite.imageUrl ? (
                                    <img src={favorite.imageUrl} alt="" className="w-full h-full object-contain p-1.5" />
                                ) : (
                                    <span className="material-symbols-outlined text-[#16a3b2] text-2xl">
                                        {type?.icon || 'category'}
                                    </span>
                                )}
                            </div>

                            <div className="flex-grow min-w-0">
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#16a3b2]">
                                    <span className="material-symbols-outlined text-sm">{type?.icon || 'category'}</span>
                                    {type ? (tr ? type.tr : type.en) : favorite.componentType}
                                </span>
                                <h3 className="text-sm sm:text-base font-semibold text-white leading-tight mt-1 line-clamp-2">
                                    {favorite.brand ? `${favorite.brand} ` : ''}{favorite.name}
                                </h3>
                                {favorite.specs && (
                                    <p className="text-xs text-white/45 mt-1 line-clamp-2">{favorite.specs}</p>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 mt-auto pt-3 border-t border-white/5">
                            <span className="text-base font-bold text-[#16a3b2] whitespace-nowrap">
                                {favorite.price ? `${favorite.price.toLocaleString(tr ? 'tr-TR' : 'en-US')} TL` : '—'}
                            </span>

                            <div className="flex items-center gap-2">
                                {category && (
                                    <Link
                                        href={`/pts?category=${category}&page=1`}
                                        className="min-h-[38px] px-3 rounded-lg border border-white/10 text-white/70 text-xs font-bold flex items-center justify-center gap-1.5 hover:text-white hover:border-[#16a3b2]/50 transition-all"
                                    >
                                        {tr ? 'Parçaya Git' : 'View Part'}
                                        <span className="material-symbols-outlined text-base">arrow_forward</span>
                                    </Link>
                                )}
                                <button
                                    onClick={() => handleRemove(favorite)}
                                    disabled={isRemoving}
                                    aria-label={tr ? 'Favoriden çıkar' : 'Remove from favorites'}
                                    className="w-10 h-10 rounded-lg border border-red-500/20 bg-red-500/10 text-red-400 flex items-center justify-center hover:bg-red-500/20 active:scale-95 transition-all disabled:opacity-50"
                                >
                                    {isRemoving ? (
                                        <span className="h-4 w-4 border-2 border-red-300/30 border-t-red-300 rounded-full animate-spin" />
                                    ) : (
                                        <span className="material-symbols-outlined text-xl">heart_minus</span>
                                    )}
                                </button>
                            </div>
                        </div>
                    </article>
                );
            })}
        </div>
    );
}
