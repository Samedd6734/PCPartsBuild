'use client';

import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { api } from '@/lib/api';
import { useStoredValue } from '@/lib/useStoredValue';

const EMPTY_FORM = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
};

export default function PasswordSettingsPage() {
    const lang = useStoredValue('lang', 'tr');
    const userId = useStoredValue('userId', '');
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [showPasswords, setShowPasswords] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const tr = lang === 'tr';

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (error) setError('');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (saving) return;

        if (!formData.currentPassword || !formData.newPassword || !formData.confirmPassword) {
            setError(tr ? 'Lütfen tüm alanları doldurun.' : 'Please fill in all fields.');
            return;
        }

        if (formData.newPassword.length < 4) {
            setError(tr ? 'Yeni şifre en az 4 karakter olmalıdır.' : 'The new password must be at least 4 characters.');
            return;
        }

        if (formData.newPassword !== formData.confirmPassword) {
            setError(tr ? 'Yeni şifreler birbiriyle eşleşmiyor.' : 'The new passwords do not match.');
            return;
        }

        if (formData.newPassword === formData.currentPassword) {
            setError(tr ? 'Yeni şifre mevcut şifreden farklı olmalıdır.' : 'The new password must be different from the current one.');
            return;
        }

        setSaving(true);
        setError('');

        try {
            const response = await api.post('auth/change-password', {
                userId,
                currentPassword: formData.currentPassword,
                newPassword: formData.newPassword
            });

            let data = {};
            try {
                data = await response.json();
            } catch {
                data = {};
            }

            if (!response.ok) {
                setError(data.message || data.Message || (tr ? 'Şifre değiştirilemedi.' : 'The password could not be changed.'));
                return;
            }

            setFormData(EMPTY_FORM);
            setShowPasswords(false);

            Swal.fire({
                title: tr ? 'Başarılı' : 'Success',
                text: tr ? 'Şifreniz başarıyla güncellendi.' : 'Your password has been updated.',
                icon: 'success',
                background: '#111c22',
                color: '#fff',
                confirmButtonColor: '#16a3b2'
            });
        } catch {
            setError(tr ? 'Sunucuya bağlanılamadı. Lütfen tekrar deneyin.' : 'Could not reach the server. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="bg-[#111c22] rounded-2xl p-5 sm:p-8 border border-white/5 w-full">
            <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-white/10 pb-5 sm:pb-6">
                <div>
                    <h3 className="text-lg sm:text-xl font-semibold text-white flex items-center gap-2">
                        <span className="material-symbols-outlined text-[#16a3b2]">lock</span>
                        {tr ? 'Şifre Değiştir' : 'Change Password'}
                    </h3>
                    <p className="text-xs sm:text-sm text-white/45 mt-1.5">
                        {tr
                            ? 'Hesabının güvenliği için güçlü bir şifre kullan.'
                            : 'Use a strong password to keep your account secure.'}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="self-start sm:self-auto min-h-[40px] px-4 rounded-lg text-sm font-bold text-[#16a3b2] bg-[#16a3b2]/10 hover:text-cyan-400 transition-all"
                >
                    {showPasswords ? (tr ? 'Şifreleri Gizle' : 'Hide Passwords') : (tr ? 'Şifreleri Göster' : 'Show Passwords')}
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 max-w-xl">
                <div className="space-y-2">
                    <label htmlFor="currentPassword" className="text-[11px] font-bold text-white/40 pl-1">
                        {tr ? 'Mevcut Şifre' : 'Current Password'}
                    </label>
                    <input
                        id="currentPassword"
                        name="currentPassword"
                        type={showPasswords ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={formData.currentPassword}
                        onChange={handleChange}
                        className="w-full rounded-xl bg-black/20 border border-white/10 px-5 py-3.5 text-white placeholder-white/20 focus:border-[#16a3b2] focus:outline-none focus:ring-1 focus:ring-[#16a3b2] transition-all"
                    />
                </div>

                <div className="space-y-2">
                    <label htmlFor="newPassword" className="text-[11px] font-bold text-white/40 pl-1">
                        {tr ? 'Yeni Şifre' : 'New Password'}
                    </label>
                    <input
                        id="newPassword"
                        name="newPassword"
                        type={showPasswords ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={formData.newPassword}
                        onChange={handleChange}
                        className="w-full rounded-xl bg-black/20 border border-white/10 px-5 py-3.5 text-white placeholder-white/20 focus:border-[#16a3b2] focus:outline-none focus:ring-1 focus:ring-[#16a3b2] transition-all"
                    />
                </div>

                <div className="space-y-2">
                    <label htmlFor="confirmPassword" className="text-[11px] font-bold text-white/40 pl-1">
                        {tr ? 'Yeni Şifre (Tekrar)' : 'Confirm New Password'}
                    </label>
                    <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showPasswords ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        className="w-full rounded-xl bg-black/20 border border-white/10 px-5 py-3.5 text-white placeholder-white/20 focus:border-[#16a3b2] focus:outline-none focus:ring-1 focus:ring-[#16a3b2] transition-all"
                    />
                </div>

                {error && (
                    <div className="flex items-start gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
                        <span className="material-symbols-outlined text-lg shrink-0">error</span>
                        <span>{error}</span>
                    </div>
                )}

                <div className="pt-2">
                    <button
                        type="submit"
                        disabled={saving}
                        className={`w-full sm:w-auto sm:min-w-[200px] min-h-[48px] rounded-xl bg-[#16a3b2] px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#16a3b2]/10 hover:brightness-110 active:scale-95 transition-all ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        {saving
                            ? (tr ? 'Güncelleniyor...' : 'Updating...')
                            : (tr ? 'Şifreyi Güncelle' : 'Update Password')}
                    </button>
                </div>
            </form>
        </div>
    );
}
