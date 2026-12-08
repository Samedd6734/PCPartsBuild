'use client';

import React, { useState, useEffect, useMemo, useCallback, Suspense, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import { translations } from '@/lib/translations';
import Swal from 'sweetalert2';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { cacheManager } from '@/lib/cacheManager';
import Pagination from '@/components/Pagination';

// 1. Backend Endpoint Mappings (Singular URL Key -> Plural Backend Controller)
const ENDPOINT_MAP = {
    cpu: 'processors',
    motherboard: 'motherboards',
    ram: 'rams',
    gpu: 'gpus',
    storage: 'storages',
    psu: 'psus',
    cpuCooler: 'cpuCoolers',
    case: 'cases'
};

const COMPONENT_ENDPOINTS = ENDPOINT_MAP; // For backward compatibility within file

const ITEMS_PER_PAGE = 25;

// Per-category filter configuration: maps backend facet keys to URL params and translation keys
// facetKey: property name returned by /api/filters/{category}
// paramName: URL query parameter name matching PaginationRequestParams.cs
// labelKey: translation key for UI display
const FILTER_CONFIG = {
    cpu: [
        { facetKey: 'Brand', paramName: 'Brand', labelKey: 'filter-Brand' },
        { facetKey: 'SocketType', paramName: 'SocketType', labelKey: 'filter-SocketType' },
        { facetKey: 'CoreCount', paramName: 'CoreCount', labelKey: 'filter-CoreCount' },
        { facetKey: 'ThreadCount', paramName: 'ThreadCount', labelKey: 'filter-ThreadCount' },
        { facetKey: 'HasIntegratedGraphics', paramName: 'IntegratedGraphics', labelKey: 'filter-HasIntegratedGraphics' },
        { facetKey: 'TDP', paramName: 'TDP', labelKey: 'filter-TDP' },
        { facetKey: 'SupportedMemoryType', paramName: 'SupportedMemoryType', labelKey: 'filter-SupportedMemoryType' },
        { facetKey: 'PCIeVersion', paramName: 'PCIeVersion', labelKey: 'filter-PCIeVersion' },
    ],
    motherboard: [
        { facetKey: 'Brand', paramName: 'Brand', labelKey: 'filter-Brand' },
        { facetKey: 'SocketType', paramName: 'SocketType', labelKey: 'filter-SocketType' },
        { facetKey: 'FormFactor', paramName: 'FormFactor', labelKey: 'filter-FormFactor' },
        { facetKey: 'MemoryType', paramName: 'MemoryType', labelKey: 'filter-MemoryType' },
        { facetKey: 'M2SlotCount', paramName: 'M2SlotCount', labelKey: 'filter-M2SlotCount' },
        { facetKey: 'MemorySlotCount', paramName: 'MemorySlotCount', labelKey: 'filter-MemorySlotCount' },
        { facetKey: 'SataPortCount', paramName: 'SataPortCount', labelKey: 'filter-SataPortCount' },
        { facetKey: 'PCIex16SlotCount', paramName: 'PCIex16SlotCount', labelKey: 'filter-PCIex16SlotCount' },
        { facetKey: 'SupportsOverclock', paramName: 'SupportsOverclock', labelKey: 'filter-SupportsOverclock' },
    ],
    ram: [
        { facetKey: 'Brand', paramName: 'Brand', labelKey: 'filter-Brand' },
        { facetKey: 'MemoryType', paramName: 'MemoryType', labelKey: 'filter-MemoryType' },
        { facetKey: 'SpeedMHz', paramName: 'SpeedMHz', labelKey: 'filter-SpeedMHz' },
        { facetKey: 'CapacityGB', paramName: 'CapacityGB', labelKey: 'filter-CapacityGB' },
        { facetKey: 'CasLatency', paramName: 'CasLatency', labelKey: 'filter-CasLatency' },
        { facetKey: 'ModuleConfig', paramName: 'ModuleConfig', labelKey: 'filter-ModuleConfig' },
    ],
    gpu: [
        { facetKey: 'Brand', paramName: 'Brand', labelKey: 'filter-Brand' },
        { facetKey: 'ChipManufacturer', paramName: 'ChipManufacturer', labelKey: 'filter-ChipManufacturer' },
        { facetKey: 'VRAMGB', paramName: 'VRAMGB', labelKey: 'filter-VRAMGB' },
        { facetKey: 'GpuMemoryType', paramName: 'GpuMemoryType', labelKey: 'filter-GpuMemoryType' },
        { facetKey: 'PCIeInterface', paramName: 'PCIeInterface', labelKey: 'filter-PCIeInterface' },
        { facetKey: 'FanCount', paramName: 'FanCount', labelKey: 'filter-FanCount' },
        { facetKey: 'TDPWatt', paramName: 'TDPWatt', labelKey: 'filter-TDPWatt' },
    ],
    storage: [
        { facetKey: 'Brand', paramName: 'Brand', labelKey: 'filter-Brand' },
        { facetKey: 'StorageFormFactor', paramName: 'StorageFormFactor', labelKey: 'filter-StorageFormFactor' },
        { facetKey: 'Interface', paramName: 'Interface', labelKey: 'filter-Interface' },
        { facetKey: 'CapacityGB', paramName: 'CapacityGB', labelKey: 'filter-CapacityGB' },
    ],
    case: [
        { facetKey: 'Brand', paramName: 'Brand', labelKey: 'filter-Brand' },
        { facetKey: 'SupportedMotherboardFormFactors', paramName: 'SupportedMotherboardFormFactors', labelKey: 'filter-SupportedMotherboardFormFactors' },
        { facetKey: 'HasBuiltInPSU', paramName: 'HasBuiltInPSU', labelKey: 'filter-HasBuiltInPSU' },
    ],
    psu: [
        { facetKey: 'Brand', paramName: 'Brand', labelKey: 'filter-Brand' },
        { facetKey: 'WattageW', paramName: 'WattageW', labelKey: 'filter-WattageW' },
        { facetKey: 'Certification', paramName: 'Certification', labelKey: 'filter-Certification' },
        { facetKey: 'IsModular', paramName: 'IsModular', labelKey: 'filter-IsModular' },
        { facetKey: 'PsuFormFactor', paramName: 'PsuFormFactor', labelKey: 'filter-PsuFormFactor' },
        { facetKey: 'ATXVersion', paramName: 'ATXVersion', labelKey: 'filter-ATXVersion' },
    ],
    cpuCooler: [
        { facetKey: 'Brand', paramName: 'Brand', labelKey: 'filter-Brand' },
        { facetKey: 'CoolerType', paramName: 'CoolerType', labelKey: 'filter-CoolerType' },
        { facetKey: 'RadiatorSizeMm', paramName: 'RadiatorSizeMm', labelKey: 'filter-RadiatorSizeMm' },
        { facetKey: 'TDPCapacityW', paramName: 'TDPCapacityW', labelKey: 'filter-TDPCapacityW' },
        { facetKey: 'FanSizeMm', paramName: 'FanSizeMm', labelKey: 'filter-FanSizeMm' },
    ],
};

// Collect all possible URL param names from all categories for cleanup
const ALL_FILTER_PARAM_NAMES = [...new Set(
    Object.values(FILTER_CONFIG).flatMap(filters => filters.map(f => f.paramName))
)];

export default function PtsPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center pt-24"><div className="animate-spin text-primary material-symbols-outlined text-4xl">sync</div></div>}>
            <PtsContent />
        </Suspense>
    );
}

function PtsContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const currentPage = parseInt(searchParams.get('page')) || 1;
    const currentCategory = searchParams.get('category') || 'cpu';

    const [lang, setLang] = useState('tr');
    const [pageData, setPageData] = useState([]);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);
    const [currentBuild, setCurrentBuild] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('pts_current_build');
            if (saved) {
                try {
                    return JSON.parse(saved);
                } catch (e) {
                    console.error("Initial build parse error:", e);
                }
            }
        }
        return {
            cpu: null, motherboard: null, ram: null, gpu: null,
            storage: null, psu: null, cpuCooler: null, case: null
        };
    });
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState(searchParams.get('SearchTerm') || '');
    const [filterFacets, setFilterFacets] = useState({});
    const [facetsLoading, setFacetsLoading] = useState(false);
    const [expandedFilters, setExpandedFilters] = useState({});
    const [filterShowMore, setFilterShowMore] = useState({});
    const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
    const [isMobileSummaryOpen, setIsMobileSummaryOpen] = useState(false);

    const t = translations[lang] || translations['tr'];

    // Dil ve İlk Yükleme
    useEffect(() => {
        const savedLang = localStorage.getItem('lang') || 'tr';
        setLang(savedLang);
        
        const handleStorageChange = () => {
            setLang(localStorage.getItem('lang') || 'tr');
        };
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    // Mobile sheets: lock background scroll and close with Escape
  useEffect(() => {
    const anyOpen = isMobileFiltersOpen || isMobileSummaryOpen;
    if (!anyOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setIsMobileFiltersOpen(false);
        setIsMobileSummaryOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isMobileFiltersOpen, isMobileSummaryOpen]);

  // Build Değişikliklerini Kaydet
    useEffect(() => {
        if (typeof window !== 'undefined') {
            localStorage.setItem('pts_current_build', JSON.stringify(currentBuild));
        }
    }, [currentBuild]);

    const abortControllerRef = useRef(null);

    // Fetch available facets for sidebar dynamically
    useEffect(() => {
        let cancelled = false;
        
        // Immediately clear stale state from previous category
        setFilterFacets({});
        setExpandedFilters({});
        setFilterShowMore({});
        
        const fetchFacets = async () => {
            const backendSlug = ENDPOINT_MAP[currentCategory] || currentCategory;
            const cacheKey = `facets_${backendSlug}`;
            
            let hasCachedData = false;
            // Try loading from localStorage cache first for Zero Loading UX
            const cachedFacets = localStorage.getItem(cacheKey);
            if (cachedFacets) {
                try {
                    const parsed = JSON.parse(cachedFacets);
                    if (parsed.timestamp > Date.now() - 1000 * 60 * 60 * 24) { // 24h TTL
                        if (!cancelled) {
                            setFilterFacets(parsed.data);
                            // Auto-expand using FILTER_CONFIG paramNames
                            const config = FILTER_CONFIG[currentCategory] || [];
                            const initialExpanded = {};
                            config.forEach(f => { initialExpanded[f.paramName] = true; });
                            setExpandedFilters(initialExpanded);
                        }
                        hasCachedData = true;
                    }
                } catch (e) {
                    localStorage.removeItem(cacheKey);
                }
            }

            if (!hasCachedData && !cancelled) {
                setFacetsLoading(true);
            }
            try {
                const res = await api.get(`/filters/${backendSlug}`);
                if (res.ok && !cancelled) {
                    const data = await res.json();
                    setFilterFacets(data);
                    
                    // Save to localStorage for next time
                    localStorage.setItem(cacheKey, JSON.stringify({
                        timestamp: Date.now(),
                        data: data
                    }));

                    // Auto-expand using FILTER_CONFIG paramNames
                    const config = FILTER_CONFIG[currentCategory] || [];
                    const initialExpanded = {};
                    config.forEach(f => { initialExpanded[f.paramName] = true; });
                    setExpandedFilters(initialExpanded);
                } else if (!res.ok) {
                    console.error("Facet API error:", res.status);
                }
            } catch (e) {
                console.error("Facet load error:", e);
            } finally {
                if (!cancelled) setFacetsLoading(false);
            }
        };
        fetchFacets();
        
        return () => { cancelled = true; };
    }, [currentCategory]);

    // Veri Çekme (Lazy Load + Caching via LocalStorage)
    useEffect(() => {
        const fetchData = async () => {
            const page = Math.max(1, currentPage);
            
            // Build API query string mapping all relevant searchParams
            const apiParams = new URLSearchParams(searchParams.toString());
            apiParams.set('PageNumber', page);
            apiParams.set('PageSize', '25');
            apiParams.delete('category'); // handled via routing endpoint
            apiParams.delete('page');

            // Add Compatibility Sorting Parameters
            if (currentCategory === 'cpu') {
                if (currentBuild.motherboard) apiParams.set('CompatibleMotherboardSocket', currentBuild.motherboard.socketType);
            } else if (currentCategory === 'motherboard') {
                if (currentBuild.cpu) apiParams.set('CompatibleCpuSocket', currentBuild.cpu.socketType);
                if (currentBuild.ram) apiParams.set('CompatibleRamMemoryType', currentBuild.ram.memoryType);
            } else if (currentCategory === 'ram') {
                if (currentBuild.motherboard) apiParams.set('CompatibleMotherboardMemoryType', currentBuild.motherboard.memoryType);
            } else if (currentCategory === 'case') {
                if (currentBuild.motherboard) apiParams.set('CompatibleMotherboardFormFactor', currentBuild.motherboard.formFactor);
                if (currentBuild.gpu) apiParams.set('CompatibleGpuLength', currentBuild.gpu.lengthMm || 0);
                if (currentBuild.cpuCooler) {
                    apiParams.set('CompatibleCoolerHeight', currentBuild.cpuCooler.heightMm || 0);
                    apiParams.set('CompatibleCoolerRadiatorSize', currentBuild.cpuCooler.radiatorSizeMm || 0);
                }
            } else if (currentCategory === 'gpu') {
                if (currentBuild.case) apiParams.set('CompatibleCaseMaxGpuLength', currentBuild.case.maxGPULengthMm || 0);
                if (currentBuild.psu) apiParams.set('CompatiblePsuWattage', currentBuild.psu.wattageW || 0);
                if (currentBuild.cpu) apiParams.set('CompatibleCpuTdp', currentBuild.cpu.tdp || 0);
            } else if (currentCategory === 'storage') {
                if (currentBuild.motherboard) {
                    apiParams.set('CompatibleMoboM2Slots', currentBuild.motherboard.m2SlotCount || 0);
                    apiParams.set('CompatibleMotherboardId', currentBuild.motherboard.id);
                }
            } else if (currentCategory === 'psu') {
                if (currentBuild.cpu && currentBuild.cpu.tdp) apiParams.set('CompatibleCpuTdp', currentBuild.cpu.tdp);
                if (currentBuild.gpu && currentBuild.gpu.tdpWatt) apiParams.set('CompatibleGpuTdp', currentBuild.gpu.tdpWatt);
            } else if (currentCategory === 'cpuCooler') {
                if (currentBuild.cpu) {
                    apiParams.set('CompatibleCpuSocket', currentBuild.cpu.socketType);
                    apiParams.set('CompatibleCpuTdp', currentBuild.cpu.tdp || 0);
                }
                if (currentBuild.case) {
                    apiParams.set('CompatibleCaseMaxCoolerHeight', currentBuild.case.maxCPUCoolerHeightMm || 0);
                    apiParams.set('CompatibleCaseFrontRad', currentBuild.case.frontRadiatorSupportMm || 0);
                    apiParams.set('CompatibleCaseTopRad', currentBuild.case.topRadiatorSupportMm || 0);
                }
            }

            const queryStrForCache = apiParams.toString();
            const cacheKey = cacheManager.generateKey(currentCategory, queryStrForCache);
            
            const cachedData = cacheManager.getFromCache(cacheKey);
            
            if (cachedData) {
                // Support both formats from cache for transition period
                setPageData(cachedData.data || cachedData.Data || []);
                setTotalPages(cachedData.totalPages || cachedData.TotalPages || 1);
                setTotalCount(typeof cachedData.totalCount !== 'undefined' ? cachedData.totalCount : (typeof cachedData.TotalCount !== 'undefined' ? cachedData.TotalCount : 0));
                setLoading(false);
                return; // Zero loading time
            }
            
            // Cancel previous in-flight request
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
            // Create new controller for current request
            abortControllerRef.current = new AbortController();
            const signal = abortControllerRef.current.signal;

            setLoading(true);
            try {
                const backendSlug = ENDPOINT_MAP[currentCategory] || currentCategory;
                const response = await api.get(`/${backendSlug}?${apiParams.toString()}`, {
                    signal: signal
                });
                
                if (response.ok) {
                    const data = await response.json();
                    
                    // Case-insensitive mapping for maximum robustness
                    const items = data.data || data.Data || [];
                    const count = typeof data.totalCount !== 'undefined' ? data.totalCount : (typeof data.TotalCount !== 'undefined' ? data.TotalCount : 0);
                    const pages = data.totalPages || data.TotalPages || 1;

                    setPageData(items);
                    setTotalPages(pages);
                    setTotalCount(count);

                    // Cache duration 1 hour (Standardize cache format to PascalCase for internal consistency)
                    cacheManager.saveToCache(cacheKey, { 
                        Data: items, 
                        TotalPages: pages,
                        TotalCount: count
                    }, 1);
                }
            } catch (error) {
                if (error.name === 'AbortError') {
                    return; // Silent catch for cancellation
                }
                console.error("Fetch error:", error);
            } finally {
                // Only reset loading if this specific request is still the active one
                if (!signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchData();
        
        // Cleanup on unmount
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
        
    }, [currentCategory, currentPage, searchParams, currentBuild]);
    
    // Auto-scroll to top on pagination change
    useEffect(() => {
        if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [currentPage]);

    // Search input debounce to URL syncing
    useEffect(() => {
        const delay = setTimeout(() => {
            const params = new URLSearchParams(searchParams.toString());
            if (searchQuery) params.set('SearchTerm', searchQuery);
            else params.delete('SearchTerm');
            
            if (params.get('SearchTerm') !== searchParams.get('SearchTerm')) {
                params.set('page', '1');
                router.push(`${pathname}?${params.toString()}`, { scroll: false });
            }
        }, 500);
        return () => clearTimeout(delay);
    }, [searchQuery, searchParams, pathname, router]);

    const isMoboCompatibleWithCase = (moboSizeStr, caseSupportedStr) => {
        if (!moboSizeStr || !caseSupportedStr) return true;
        const m = moboSizeStr.toLowerCase();
        let moboSize = 0;
        if (m.includes('e-atx') || m.includes('eatx') || m.includes('extended')) moboSize = 4;
        else if (m.includes('atx')) moboSize = 3;
        else if (m.includes('micro') || m.includes('matx') || m.includes('m-atx')) moboSize = 2;
        else if (m.includes('mini') || m.includes('mitx') || m.includes('m-itx') || m.includes('itx')) moboSize = 1;

        const c = caseSupportedStr.toLowerCase();
        let caseMax = 0;
        if (c.includes('e-atx') || c.includes('eatx') || c.includes('extended')) caseMax = 4;
        else if (c.includes('atx')) caseMax = 3;
        else if (c.includes('micro') || c.includes('matx') || c.includes('m-atx')) caseMax = 2;
        else if (c.includes('mini') || c.includes('mitx') || c.includes('m-itx') || c.includes('itx')) caseMax = 1;

        if (moboSize > 0 && caseMax > 0) return moboSize <= caseMax;
        return c.includes(m);
    };

    // Uyumsuzluk Kontrolü (Gelişmiş)
    const compatibilityInfo = useMemo(() => {
        const messages = {};
        const items = pageData || [];
        
        items.forEach(item => {
            let failReason = "";
            let isCompatible = true;

            const normalize = v => v ? String(v).trim().toLowerCase() : "";

            if (currentCategory === 'cpu') {
                if (currentBuild.motherboard && normalize(item.socketType) !== normalize(currentBuild.motherboard.socketType)) {
                    isCompatible = false;
                    failReason = t["incompatible-socket-cpu"] || `Anakart (${currentBuild.motherboard.socketType}) ile uyumsuz.`;
                }
            }

            if (currentCategory === 'motherboard') {
                if (currentBuild.cpu && normalize(item.socketType) !== normalize(currentBuild.cpu.socketType)) {
                    isCompatible = false;
                    failReason = t["incompatible-socket-mobo"] || `İşlemci (${currentBuild.cpu.socketType}) ile uyumsuz.`;
                }
                if (currentBuild.ram && normalize(item.memoryType) !== normalize(currentBuild.ram.memoryType)) {
                    isCompatible = false;
                    failReason = t["incompatible-ramType"] || `RAM tipi (${currentBuild.ram.memoryType}) ile uyumsuz.`;
                }
                if (currentBuild.case && !isMoboCompatibleWithCase(item.formFactor, currentBuild.case.supportedMotherboardFormFactors)) {
                    isCompatible = false;
                    failReason = `Kasa (${currentBuild.case.supportedMotherboardFormFactors}) bu boyutu desteklemiyor.`;
                }
            }

            if (currentCategory === 'ram') {
                if (currentBuild.motherboard && normalize(item.memoryType) !== normalize(currentBuild.motherboard.memoryType)) {
                    isCompatible = false;
                    failReason = t["incompatible-ramType"] || `Anakartın desteklediği bellek tipi (${currentBuild.motherboard.memoryType}) ile uyumsuz.`;
                }
                if (currentBuild.motherboard && currentBuild.motherboard.memorySlotCount > 0) {
                    let ramMod = 0;
                    if (item.moduleConfig) {
                        const idx = item.moduleConfig.toLowerCase().indexOf('x');
                        if (idx > 0) ramMod = parseInt(item.moduleConfig.substring(0, idx));
                    }
                    if (ramMod > currentBuild.motherboard.memorySlotCount) {
                        isCompatible = false;
                        failReason = `RAM kiti ${ramMod} modüllü, anakartta ${currentBuild.motherboard.memorySlotCount} slot var.`;
                    }
                }
            }

            if (currentCategory === 'gpu') {
                if (currentBuild.case && currentBuild.case.maxGPULengthMm > 0 && item.lengthMm > currentBuild.case.maxGPULengthMm) {
                    isCompatible = false;
                    failReason = `Kasanın Max GPU kapasitesini (${currentBuild.case.maxGPULengthMm}mm) aşıyor.`;
                }
                if (currentBuild.psu && currentBuild.psu.wattageW > 0) {
                    const req = Math.ceil(((currentBuild.cpu?.tdp || 0) + (item.tdpWatt || 0)) * 1.25);
                    if (currentBuild.psu.wattageW < req) {
                        isCompatible = false;
                        failReason = `Seçtiğiniz PSU (${currentBuild.psu.wattageW}W) yetersiz, ${req}W gerekli.`;
                    }
                }
            }

            if (currentCategory === 'storage') {
                if (currentBuild.motherboard && normalize(item.formFactor).includes('m.2') && currentBuild.motherboard.m2SlotCount <= 0) {
                    isCompatible = false;
                    failReason = `Seçilen anakartta M.2 slotu bulunmuyor.`;
                }
            }

            if (currentCategory === 'case') {
                if (currentBuild.motherboard && !isMoboCompatibleWithCase(currentBuild.motherboard.formFactor, item.supportedMotherboardFormFactors)) {
                    isCompatible = false;
                    failReason = `Seçtiğiniz anakart boyutu (${currentBuild.motherboard.formFactor}) bu kasaya sığmaz.`;
                }
                if (currentBuild.gpu && item.maxGPULengthMm > 0 && currentBuild.gpu.lengthMm > item.maxGPULengthMm) {
                    isCompatible = false;
                    failReason = `Seçtiğiniz ekran kartı (${currentBuild.gpu.lengthMm}mm) bu kasaya sığmıyor.`;
                }
                if (currentBuild.cpuCooler) {
                    if (normalize(currentBuild.cpuCooler.coolerType).includes('air') || normalize(currentBuild.cpuCooler.coolerType).includes('hava')) {
                        if (item.maxCPUCoolerHeightMm > 0 && currentBuild.cpuCooler.heightMm > item.maxCPUCoolerHeightMm) {
                            isCompatible = false;
                            failReason = `Soğutucu yüksekliği (${currentBuild.cpuCooler.heightMm}mm) kasaya fazla.`;
                        }
                    } else if (normalize(currentBuild.cpuCooler.coolerType).includes('liquid') || normalize(currentBuild.cpuCooler.coolerType).includes('sıvı')) {
                        const r = currentBuild.cpuCooler.radiatorSizeMm || 0;
                        if (r > 0 && (item.frontRadiatorSupportMm > 0 || item.topRadiatorSupportMm > 0)) {
                            if (r > item.frontRadiatorSupportMm && r > item.topRadiatorSupportMm) {
                                isCompatible = false;
                                failReason = `Kasa ${r}mm radyatörü desteklemiyor.`;
                            }
                        }
                    }
                }
            }

            if (currentCategory === 'psu') {
                const gpuRecPsu = currentBuild.gpu?.recommendedPSUW || 0;
                const cpuTdp = currentBuild.cpu?.tdp || 0;
                const gpuTdp = currentBuild.gpu?.tdpWatt || 0;
                const req = gpuRecPsu > 0 ? gpuRecPsu : (cpuTdp > 0 || gpuTdp > 0 ? Math.ceil((cpuTdp + gpuTdp) * 1.25) : 0);
                if (req > 0 && item.wattageW > 0 && item.wattageW < req) {
                    isCompatible = false;
                    failReason = `Sistemin tahmini güvenli güç tüketimi için (${req}W) yetersiz.`;
                }
            }

            if (currentCategory === 'cpuCooler') {
                if (currentBuild.cpu && item.supportedSockets && !normalize(item.supportedSockets).includes(normalize(currentBuild.cpu.socketType))) {
                    isCompatible = false;
                    failReason = `Soğutucu işlemcinizin soketini (${currentBuild.cpu.socketType}) desteklemiyor.`;
                }
                if (currentBuild.cpu && currentBuild.cpu.tdp > 0 && item.tdpCapacityW > 0 && item.tdpCapacityW < currentBuild.cpu.tdp) {
                    isCompatible = false;
                    failReason = `Soğutucu kapasitesi (${item.tdpCapacityW}W) işlemcinin gücünü (${currentBuild.cpu.tdp}W) karşılamıyor.`;
                }
                if (currentBuild.case) {
                    if (normalize(item.coolerType).includes('air') || normalize(item.coolerType).includes('hava')) {
                        if (currentBuild.case.maxCPUCoolerHeightMm > 0 && item.heightMm > 0 && item.heightMm > currentBuild.case.maxCPUCoolerHeightMm) {
                            isCompatible = false;
                            failReason = `Kasanın izin verdiği maksimum yüksekliği (${currentBuild.case.maxCPUCoolerHeightMm}mm) aşıyor.`;
                        }
                    } else if (normalize(item.coolerType).includes('liquid') || normalize(item.coolerType).includes('sıvı')) {
                        const r = item.radiatorSizeMm || 0;
                        const front = currentBuild.case.frontRadiatorSupportMm || 0;
                        const top = currentBuild.case.topRadiatorSupportMm || 0;
                        if (r > 0 && (front > 0 || top > 0)) {
                            if (r > front && r > top) {
                                isCompatible = false;
                                failReason = `Seçtiğiniz kasa bu radyatör boyutunu (${r}mm) desteklemiyor.`;
                            }
                        }
                    }
                }
            }

            if (!isCompatible) messages[item.id] = failReason;
        });
        return messages;
    }, [pageData, currentCategory, currentBuild, t]);

    // Filtreleme ve Arama (Artık tamamen Backend hallediyor, burada sadece uyumluluk sıralaması)
    const filteredItems = useMemo(() => {
        let items = [...(pageData || [])];

        // Uyumlu olanları öne çıkar
        items.sort((a, b) => {
            const isAInc = !!compatibilityInfo[a.id] ? 1 : 0;
            const isBInc = !!compatibilityInfo[b.id] ? 1 : 0;
            if (isAInc !== isBInc) return isAInc - isBInc;
            return 0;
        });

        return items;
    }, [pageData, compatibilityInfo]);

    const paginatedItems = filteredItems;

    // Hesaplamalar
    const totals = useMemo(() => {
        const cpuTdp = currentBuild.cpu?.tdp || 0;
        const gpuTdp = currentBuild.gpu?.tdpWatt || 0;
        const gpuRecPsu = currentBuild.gpu?.recommendedPSUW || 0;
        const wattage = cpuTdp + gpuTdp;
        const price = Object.values(currentBuild).reduce((sum, item) => sum + (item?.price || 0), 0);
        let psu = 0;
        if (gpuRecPsu > 0) {
            psu = gpuRecPsu;
        } else if (cpuTdp > 0 || gpuTdp > 0) {
            psu = Math.ceil(((cpuTdp + gpuTdp) * 1.25) / 50) * 50;
        }
        return { wattage, psu, price };
    }, [currentBuild]);

    const { wattage, psu, price } = totals;

    const selectedCount = Object.values(currentBuild).filter(Boolean).length;
    const activeFilterCount = ALL_FILTER_PARAM_NAMES.reduce((count, name) => {
        const value = searchParams.get(name);
        return value ? count + value.split(',').filter(Boolean).length : count;
    }, 0);

    const handleCategoryChange = (cat) => {
        // Clear ALL filter params from URL - only keep category and page
        router.push(`${pathname}?category=${cat}&page=1`, { scroll: false });
        setSearchQuery('');
        setIsMobileFiltersOpen(false);
        setIsMobileSummaryOpen(false);
        // State resets are handled by the facets useEffect via currentCategory dependency
    };
    const addToBuild = (item) => setCurrentBuild(prev => ({ ...prev, [currentCategory]: item }));
    const removeFromBuild = (type) => setCurrentBuild(prev => ({ ...prev, [type]: null }));

    const saveBuild = async () => {
        const userId = localStorage.getItem('userId');

        if (!userId) {
            const result = await Swal.fire({
                title: lang === 'tr' ? 'Giriş Gerekli' : 'Login Required',
                text: lang === 'tr' ? 'Sistemi kaydetmek için giriş yapmalısınız.' : 'You need to log in to save your build.',
                icon: 'info',
                showCancelButton: true,
                confirmButtonText: lang === 'tr' ? 'Giriş Yap' : 'Log In',
                cancelButtonText: lang === 'tr' ? 'Vazgeç' : 'Cancel',
                background: '#111c22',
                color: '#fff',
                confirmButtonColor: '#16a3b2'
            });
            if (result.isConfirmed) router.push('/giris');
            return;
        }

        if (selectedCount === 0) {
            Swal.fire({
                title: lang === 'tr' ? 'Sistem Boş' : 'Empty Build',
                text: lang === 'tr' ? 'Kaydetmeden önce en az bir parça seçin.' : 'Select at least one part before saving.',
                icon: 'warning',
                background: '#111c22',
                color: '#fff',
                confirmButtonColor: '#16a3b2'
            });
            return;
        }

        const { value: buildName } = await Swal.fire({
            title: lang === 'tr' ? 'Sistemi Kaydet' : 'Save Build',
            input: 'text',
            inputLabel: lang === 'tr' ? 'Sistem adı' : 'Build name',
            inputValue: lang === 'tr' ? 'Sistemim' : 'My Build',
            showCancelButton: true,
            confirmButtonText: lang === 'tr' ? 'Kaydet' : 'Save',
            cancelButtonText: lang === 'tr' ? 'Vazgeç' : 'Cancel',
            background: '#111c22',
            color: '#fff',
            confirmButtonColor: '#16a3b2',
            inputValidator: (value) => (!value || !value.trim())
                ? (lang === 'tr' ? 'Bir sistem adı girin.' : 'Enter a build name.')
                : undefined
        });

        if (!buildName) return;

        try {
            const response = await api.post('builds/save', {
                userId,
                buildName: buildName.trim(),
                cpuId: currentBuild.cpu?.id ?? null,
                motherboardId: currentBuild.motherboard?.id ?? null,
                ramId: currentBuild.ram?.id ?? null,
                gpuId: currentBuild.gpu?.id ?? null,
                storageId: currentBuild.storage?.id ?? null,
                caseId: currentBuild.case?.id ?? null,
                psuId: currentBuild.psu?.id ?? null,
                cpuCoolerId: currentBuild.cpuCooler?.id ?? null,
                totalPrice: totals.price || 0
            });

            if (!response.ok) throw new Error('save failed');

            const result = await Swal.fire({
                title: lang === 'tr' ? 'Kaydedildi' : 'Saved',
                text: lang === 'tr' ? 'Sisteminiz hesabınıza kaydedildi.' : 'Your build was saved to your account.',
                icon: 'success',
                showCancelButton: true,
                confirmButtonText: lang === 'tr' ? 'Sistemlerime Git' : 'Go to My Builds',
                cancelButtonText: lang === 'tr' ? 'Kapat' : 'Close',
                background: '#111c22',
                color: '#fff',
                confirmButtonColor: '#16a3b2'
            });
            if (result.isConfirmed) router.push('/hesabim/sistemlerim');
        } catch {
            Swal.fire({
                title: lang === 'tr' ? 'Hata' : 'Error',
                text: lang === 'tr' ? 'Sistem kaydedilemedi.' : 'The build could not be saved.',
                icon: 'error',
                background: '#111c22',
                color: '#fff'
            });
        }
    };

    const clearAllFilters = () => {
        const params = new URLSearchParams(searchParams.toString());
        ALL_FILTER_PARAM_NAMES.forEach(name => params.delete(name));
        params.delete('SearchTerm');
        params.set('page', '1');
        setSearchQuery('');
        router.push(`${pathname}?${params.toString()}`, { scroll: false });
    };

    const handleFilterChange = (propName, value) => {
        const params = new URLSearchParams(searchParams.toString());
        const stringVal = String(value);
        const currentVals = params.get(propName) ? params.get(propName).split(',') : [];
        let newVals;
        
        if (currentVals.includes(stringVal)) {
            newVals = currentVals.filter(v => v !== stringVal);
        } else {
            newVals = [...currentVals, stringVal];
        }
        
        if (newVals.length > 0) {
            params.set(propName, newVals.join(','));
        } else {
            params.delete(propName);
        }
        
        params.set('page', '1');
        router.push(`${pathname}?${params.toString()}`, { scroll: false });
    };

    // Config-driven filter mapping: uses FILTER_CONFIG for current category
    // Each filter has a stable paramName (URL param), labelKey (translation), and facetKey (backend response)
    const dynamicFilterProps = useMemo(() => {
        if (!filterFacets || typeof filterFacets !== 'object') return [];
        
        const config = FILTER_CONFIG[currentCategory] || [];
        
        // Convert all keys in filterFacets to lower case for case-insensitive lookup
        const facetsMap = {};
        Object.entries(filterFacets).forEach(([k, v]) => {
            facetsMap[k.toLowerCase()] = v;
        });
        
        return config
            .map(({ facetKey, paramName, labelKey }) => {
                const values = facetsMap[facetKey.toLowerCase()];
                if (!values || !Array.isArray(values) || values.length === 0) return null;
                return { prop: paramName, labelKey, values };
            })
            .filter(Boolean);
    }, [filterFacets, currentCategory]);

    const filterListContent = (
        <div className="space-y-1">
            {facetsLoading ? (
                <div className="space-y-4 animate-pulse p-2">
                    <div className="h-6 bg-gray-200 dark:bg-gray-800 rounded w-1/3"></div>
                    <div className="space-y-2">
                        <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-1/2"></div>
                        <div className="h-4 bg-gray-200 dark:bg-gray-800 rounded w-2/3"></div>
                    </div>
                </div>
            ) : dynamicFilterProps.length > 0 ? (
                dynamicFilterProps.map(({ prop, labelKey, values }) => {
                    const currentUrlVals = searchParams.get(prop) ? searchParams.get(prop).split(',') : [];
                    return (
                        <div key={prop} className="border-b border-gray-50 dark:border-gray-800 last:border-0 py-2">
                            <button
                                className="w-full flex justify-between items-center py-2 text-left group"
                                onClick={() => setExpandedFilters(p => ({ ...p, [prop]: !p[prop] }))}
                            >
                                <span className="text-xs font-bold text-gray-500 dark:text-gray-400 group-hover:text-primary">
                                    {t[labelKey] || t[`filter-${prop}`] || prop}
                                </span>
                                <span className={`material-symbols-outlined text-gray-400 transition-transform ${expandedFilters[prop] ? 'rotate-180' : ''}`}>expand_more</span>
                            </button>
                            {expandedFilters[prop] && (
                                <div className="space-y-1 mt-1 pb-3">
                                    {(filterShowMore[prop] ? values : values.slice(0, 5)).map(v => (
                                        <label key={v} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer min-h-[44px]">
                                            <input
                                                type="checkbox"
                                                className="rounded border-gray-300 dark:border-gray-700 text-primary focus:ring-primary h-4 w-4 shrink-0"
                                                checked={currentUrlVals.includes(String(v))}
                                                onChange={() => handleFilterChange(prop, v)}
                                            />
                                            <span className="text-sm text-gray-700 dark:text-gray-300 font-medium">{v === 'true' ? t['filter-true'] : v === 'false' ? t['filter-false'] : v}</span>
                                        </label>
                                    ))}
                                    {values.length > 5 && (
                                        <button onClick={() => setFilterShowMore(p => ({ ...p, [prop]: !p[prop] }))} className="text-[10px] font-bold text-primary px-2 mt-1 py-2">
                                            {filterShowMore[prop] ? t["action-show-less"] : t["action-show-all"]}
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })
            ) : (
                <div className="py-8 text-center bg-gray-50 dark:bg-white/5 rounded-xl border border-dashed border-gray-200 dark:border-gray-800">
                    <span className="material-symbols-outlined text-gray-300 dark:text-gray-700 text-3xl mb-1">filter_list_off</span>
                    <p className="text-[11px] text-gray-400 font-bold px-4">{t["no-filters-available"] || "Filtre Bulunamadı"}</p>
                </div>
            )}
        </div>
    );

    const summaryContent = (
        <>
            <div className="p-4 space-y-3 max-h-[32dvh] lg:max-h-[45vh] overflow-y-auto custom-scrollbar">
                {Object.entries(currentBuild).map(([type, item]) => item && (
                    <div key={type} className="flex items-center gap-3 p-2 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-transparent hover:border-primary/20 transition-all">
                        <div className="w-12 h-12 bg-white dark:bg-gray-900 border dark:border-gray-800 rounded-lg p-1.5 shrink-0">
                            <img src={item.imageUrl} className="w-full h-full object-contain" alt="" />
                        </div>
                        <div className="flex-grow min-w-0">
                            <span className="text-[10px] font-bold text-primary block">{t[`tab-${type === 'motherboard' ? 'mobo' : type === 'cpuCooler' ? 'cooler' : type}`]}</span>
                            <p className="text-xs font-bold truncate pr-1">{item.productName}</p>
                        </div>
                        <button onClick={() => removeFromBuild(type)} className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors shrink-0" aria-label={t["action-remove"]}>
                            <span className="material-symbols-outlined text-lg">close</span>
                        </button>
                    </div>
                ))}
                {selectedCount === 0 && (
                    <div className="text-center py-10 opacity-20">
                        <span className="material-symbols-outlined text-4xl mb-2">add_shopping_cart</span>
                        <p className="text-[11px] font-bold">{t["msg-no-parts"]}</p>
                    </div>
                )}
            </div>
            <div className="p-5 bg-gray-50 dark:bg-white/5 border-t border-gray-100 dark:border-gray-800 space-y-5">
                <div className="space-y-2 text-[11px] font-bold text-gray-500">
                    <div className="flex justify-between"><span>{t["summary-estimated"]}</span><span className="text-gray-900 dark:text-white">{totals.wattage} W</span></div>
                    <div className="flex justify-between"><span>{t["summary-recommended"]}</span><span className="text-green-600">{totals.psu} W</span></div>
                </div>
                <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                    <div className="flex justify-between items-baseline mb-5">
                        <span className="text-[11px] font-bold">{t["summary-total"]}</span>
                        <span className="text-2xl font-bold text-primary">{(totals.price || 0).toLocaleString()} TL</span>
                    </div>
                    <button onClick={saveBuild} className="w-full bg-primary hover:brightness-110 text-white font-bold py-4 rounded-xl shadow-xl shadow-primary/20 transition-all text-xs flex items-center justify-center gap-3 active:scale-95">
                        <span className="material-symbols-outlined text-lg">save_as</span>
                        {t["action-save-system"]}
                    </button>
                </div>
            </div>
        </>
    );

    return (
        <div className="flex flex-col flex-1 bg-background-light dark:bg-background-dark min-h-screen pt-16 lg:pt-28 pb-24 lg:pb-0">
            
            {/* Premium Segmented Control - SCROLLABLE */}
            <div className="sticky top-16 lg:static w-full bg-[#111c22]/95 backdrop-blur-md border-b border-white/5 shadow-2xl overflow-hidden z-30">
                <div className="w-full h-14 lg:h-16 flex items-center px-2 sm:px-6 lg:px-12 xl:px-24 overflow-x-auto no-scrollbar scroll-smooth">
                    <div className="flex h-full min-w-max">
                        {Object.keys(COMPONENT_ENDPOINTS).map(cat => {
                            const isSelected = !!currentBuild[cat];
                            const isActive = currentCategory === cat;
                            return (
                                <button
                                    key={cat}
                                    onClick={() => handleCategoryChange(cat)}
                                    className={`relative flex items-center gap-2 lg:gap-3 h-full px-3.5 sm:px-5 lg:px-8 text-[11px] lg:text-xs font-bold transition-all duration-300 group
                                        ${isActive 
                                            ? 'text-primary bg-primary/5 after:content-[""] after:absolute after:bottom-0 after:left-0 after:w-full after:h-[3px] after:bg-primary after:shadow-[0_-4px_12px_rgba(22,163,178,0.5)]' 
                                            : isSelected 
                                                ? 'text-green-500/80 hover:text-green-400 hover:bg-white/5' 
                                                : 'text-white/40 hover:text-white hover:bg-white/5'
                                        }
                                    `}
                                >
                                    <div className="relative flex items-center gap-1.5 lg:gap-2.5">
                                        <span className={`material-symbols-outlined text-lg transition-transform duration-300 group-hover:scale-110 ${isActive ? 'scale-110' : ''}`}>
                                            {getIcon(cat)}
                                        </span>
                                        <span className="whitespace-nowrap">{t[`tab-${cat === 'motherboard' ? 'mobo' : cat === 'cpuCooler' ? 'cooler' : cat}`]}</span>
                                        
                                        {/* Completed Indicator - Minimalist Checkmark */}
                                        {isSelected && !isActive && (
                                            <motion.span 
                                                initial={{ scale: 0, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                className="material-symbols-outlined text-sm text-green-500"
                                            >
                                                check_circle
                                            </motion.span>
                                        )}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            <main className="w-full py-4 lg:py-8 px-3 sm:px-6 lg:px-12 xl:px-24">
                <div className="flex flex-col lg:flex-row gap-8">
                    
                    {/* Left Sidebar: Filters - STICKY PINNED (Desktop) */}
                    <aside className="hidden lg:block w-full lg:w-1/4">
                        <div className="sticky top-24 h-fit max-h-[calc(100vh-120px)] overflow-y-auto custom-scrollbar bg-white dark:bg-card-darker rounded-xl border border-gray-200 dark:border-gray-800 shadow-xl">
                            <div className="p-5 border-b border-gray-100 dark:border-gray-800">
                                <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-4">{t["filter-title"]}</h3>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder={t["search-placeholder"]}
                                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 text-sm focus:border-primary outline-none transition-all"
                                    />
                                </div>
                            </div>
                            <div className="p-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
                                {filterListContent}
                            </div>
                        </div>
                    </aside>

                    {/* Middle: Component List */}
                    <div className="w-full lg:w-2/4">
                        {/* Mobile toolbar */}
                        <div className="lg:hidden mb-4">
                            <div className="flex items-center gap-2">
                                <div className="relative flex-1">
                                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xl">search</span>
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder={t["search-placeholder"]}
                                        className="w-full bg-white dark:bg-card-dark border border-gray-200 dark:border-gray-700 rounded-xl pl-10 pr-3 py-3 text-base text-gray-900 dark:text-white focus:border-primary outline-none transition-all"
                                    />
                                </div>
                                <button
                                    onClick={() => setIsMobileFiltersOpen(true)}
                                    className="relative shrink-0 h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-card-dark flex items-center gap-2 active:scale-95 transition-all"
                                >
                                    <span className="material-symbols-outlined text-xl text-primary">tune</span>
                                    <span className="text-[10px] font-bold">{t["mobile-filters"]}</span>
                                    {activeFilterCount > 0 && (
                                        <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center">
                                            {activeFilterCount}
                                        </span>
                                    )}
                                </button>
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-3">
                                <h2 className="text-base font-bold uppercase text-gray-900 dark:text-white tracking-tight truncate">
                                    {t[`step-title-${currentCategory === 'motherboard' ? 'motherboard' : currentCategory}`]}
                                </h2>
                                <div className="flex items-center gap-3 shrink-0">
                                    <span className="text-[11px] font-bold text-gray-500">
                                        {totalCount} {lang === 'tr' ? 'parça' : 'items'}
                                    </span>
                                    {activeFilterCount > 0 && (
                                        <button onClick={clearAllFilters} className="text-[10px] font-bold text-primary">
                                            {t["action-clear-filters"]}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="hidden lg:flex justify-between items-end mb-6 bg-gradient-to-r from-primary/10 to-transparent p-5 rounded-xl border-l-4 border-primary">
                            <div>
                                <h2 className="text-xl font-bold uppercase text-gray-900 dark:text-white tracking-tight">{t[`step-title-${currentCategory === 'motherboard' ? 'motherboard' : currentCategory}`]}</h2>
                                <p className="text-[11px] font-bold text-gray-500 mt-1">{totalCount} {lang === 'tr' ? 'Parça Listeleniyor' : 'Components Found'}</p>
                            </div>
                        </div>

                        <div className="space-y-3 sm:space-y-4 min-h-[500px]">
                            {loading ? (
                                Array.from({ length: 25 }).map((_, index) => (
                                    <SkeletonCard key={`skeleton-${index}`} />
                                ))
                            ) : paginatedItems.map((item) => {
                                const isSelected = currentBuild[currentCategory]?.id === item.id;
                                const inc = compatibilityInfo[item.id] && !isSelected;
                                return (
                                    <div key={item.id} className={`group bg-white dark:bg-card-dark p-3 sm:p-4 rounded-xl border transition-all duration-300 flex gap-3 sm:gap-6 ${isSelected ? 'border-primary shadow-2xl bg-primary/5' : 'border-gray-200 dark:border-gray-700 hover:border-primary/40'} ${inc ? 'opacity-60 saturate-50' : ''}`}>
                                        <div className="w-20 h-20 sm:w-32 sm:h-32 bg-gray-50 dark:bg-gray-800/50 rounded-xl flex items-center justify-center p-2 sm:p-3 shrink-0 border border-transparent group-hover:border-primary/10 transition-colors">
                                            <img src={item.imageUrl || `https://placehold.co/100?text=${item.brand}`} className="max-h-full max-w-full object-contain" alt="" />
                                        </div>
                                        <div className="flex-grow min-w-0 flex flex-col justify-between py-0.5 sm:py-1">
                                            <div>
                                                <h4 className="text-sm sm:text-lg font-bold text-gray-900 dark:text-white leading-tight tracking-tight line-clamp-2">{item.productName}</h4>
                                                <div className="mt-2 sm:mt-3 grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2">
                                                    {renderSpecs(item, currentCategory, lang)}
                                                </div>
                                                {inc && (
                                                    <div className="mt-2 sm:mt-3 flex items-start gap-1.5 text-red-600 bg-red-100/50 dark:bg-red-500/10 px-2 sm:px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/50">
                                                        <span className="material-symbols-outlined text-sm shrink-0">report_problem</span>
                                                        <span className="text-[9px] sm:text-[10px] font-bold tracking-wide leading-snug">{compatibilityInfo[item.id]}</span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex items-center justify-between gap-2 border-t border-gray-100 dark:border-gray-800 pt-2.5 mt-2.5 sm:pt-3 sm:mt-3">
                                                <span className="text-base sm:text-xl font-bold text-primary group-hover:scale-105 transition-transform origin-left truncate">{item.price ? `${item.price.toLocaleString()} TL` : (lang === 'tr' ? 'Stokta Yok' : 'Out of Stock')}</span>
                                                <button 
                                                    onClick={() => addToBuild(item)}
                                                    disabled={isSelected}
                                                    className={`shrink-0 min-h-[40px] px-4 sm:px-6 py-2 rounded-lg font-bold text-[11px] sm:text-xs transition-all ${isSelected ? 'bg-green-600 text-white' : 'bg-primary text-white hover:brightness-110 active:scale-95 shadow-lg shadow-primary/20'}`}
                                                >
                                                    {isSelected ? t["action-selected"] : t["action-add"]}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mt-6 lg:mt-10 pb-6">
                            <Pagination currentPage={currentPage} totalPages={totalPages} />
                        </div>
                    </div>

                    {/* Right Sidebar: Summary - STICKY PINNED (Desktop) */}
                    <aside className="hidden lg:block w-full lg:w-1/4">
                        <div className="sticky top-24 h-fit bg-white dark:bg-card-darker rounded-xl border border-gray-200 dark:border-gray-800 shadow-2xl flex flex-col">
                            <div className="p-5 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-white/5">
                                <h3 className="text-sm font-bold flex items-center gap-3">
                                    <span className="material-symbols-outlined text-primary">inventory_2</span>
                                    {t["System-summary"]}
                                </h3>
                            </div>
                            {summaryContent}
                        </div>
                    </aside>

                </div>
            </main>

            {/* Mobile Summary FAB */}
            <button
                onClick={() => setIsMobileSummaryOpen(true)}
                className="lg:hidden fixed bottom-nav-offset right-4 z-40 flex items-center gap-3 h-14 pl-4 pr-5 rounded-2xl bg-primary text-white shadow-2xl shadow-primary/30 active:scale-95 transition-all"
                aria-label={t["System-summary"]}
            >
                <span className="relative">
                    <span className="material-symbols-outlined text-2xl">inventory_2</span>
                    {selectedCount > 0 && (
                        <span className="absolute -top-2 -right-2 min-w-5 h-5 px-1 rounded-full bg-white text-primary text-[10px] font-bold flex items-center justify-center">
                            {selectedCount}
                        </span>
                    )}
                </span>
                <span className="flex flex-col items-start leading-none">
                    <span className="text-[10px] font-bold opacity-80">{t["System-summary"]}</span>
                    <span className="text-sm font-bold mt-0.5">{(totals.price || 0).toLocaleString()} TL</span>
                </span>
            </button>

            {/* Mobile Filters Sheet */}
            <AnimatePresence>
                {isMobileFiltersOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="lg:hidden fixed inset-0 z-[150]"
                    >
                        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setIsMobileFiltersOpen(false)} />
                        <motion.div
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
                            className="absolute inset-x-0 bottom-0 max-h-[88dvh] bg-white dark:bg-card-darker rounded-t-3xl border-t border-gray-200 dark:border-gray-700 flex flex-col shadow-2xl"
                        >
                            <div className="w-10 h-1.5 rounded-full bg-gray-300 dark:bg-gray-700 mx-auto mt-3" />
                            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-100 dark:border-gray-800">
                                <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary">tune</span>
                                    {t["mobile-filters"]}
                                    {activeFilterCount > 0 && (
                                        <span className="min-w-5 h-5 px-1 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">
                                            {activeFilterCount}
                                        </span>
                                    )}
                                </h3>
                                <div className="flex items-center gap-2">
                                    {activeFilterCount > 0 && (
                                        <button onClick={clearAllFilters} className="text-[10px] font-bold text-primary px-2 py-2">
                                            {t["action-clear-filters"]}
                                        </button>
                                    )}
                                    <button onClick={() => setIsMobileFiltersOpen(false)} className="w-10 h-10 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-300 active:scale-95 transition-all" aria-label={t["action-close"]}>
                                        <span className="material-symbols-outlined">close</span>
                                    </button>
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar px-4 py-2">
                                {filterListContent}
                            </div>
                            <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/80 dark:bg-white/[0.02] pb-[calc(1rem+env(safe-area-inset-bottom))]">
                                <button
                                    onClick={() => setIsMobileFiltersOpen(false)}
                                    className="w-full h-12 rounded-xl bg-primary text-white font-bold text-xs shadow-lg shadow-primary/20 active:scale-[0.98] transition-all"
                                >
                                    {t["action-show-results"]} ({totalCount})
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Mobile Summary Sheet */}
            <AnimatePresence>
                {isMobileSummaryOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="lg:hidden fixed inset-0 z-[150]"
                    >
                        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setIsMobileSummaryOpen(false)} />
                        <motion.div
                            initial={{ y: '100%' }}
                            animate={{ y: 0 }}
                            exit={{ y: '100%' }}
                            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
                            className="absolute inset-x-0 bottom-0 max-h-[88dvh] bg-white dark:bg-card-darker rounded-t-3xl border-t border-gray-200 dark:border-gray-700 flex flex-col shadow-2xl"
                        >
                            <div className="w-10 h-1.5 rounded-full bg-gray-300 dark:bg-gray-700 mx-auto mt-3" />
                            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-100 dark:border-gray-800">
                                <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary">inventory_2</span>
                                    {t["System-summary"]}
                                    {selectedCount > 0 && (
                                        <span className="min-w-5 h-5 px-1 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">
                                            {selectedCount}
                                        </span>
                                    )}
                                </h3>
                                <button onClick={() => setIsMobileSummaryOpen(false)} className="w-10 h-10 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-300 active:scale-95 transition-all" aria-label={t["action-close"]}>
                                    <span className="material-symbols-outlined">close</span>
                                </button>
                            </div>
                            <div className="flex-1 overflow-y-auto overscroll-contain custom-scrollbar pb-[env(safe-area-inset-bottom)]">
                                {summaryContent}
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

function getIcon(cat) {
    const icons = { cpu:'memory', motherboard:'developer_board', ram:'straighten', gpu:'videogame_asset', storage:'sd_storage', case:'computer', psu:'power', cpuCooler:'mode_fan' };
    return icons[cat] || 'build';
}

function SpecBadge({ icon, label, value }) {
    if (value === null || value === undefined || value === 'N/A' || value === 'null mm' || value === 'null GB' || value === 'null MHz' || value === '0W' || value === '0 mm' || value === '0 MB/s') return null;
    return (
        <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800/30 px-2.5 py-1.5 rounded-lg border border-gray-100 dark:border-gray-700/50 hover:border-primary/30 transition-colors">
            <span className="material-symbols-outlined text-[16px] text-primary/70">{icon}</span>
            <div className="flex flex-col leading-none justify-center">
                <span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold">{label}</span>
                <span className="text-xs text-gray-800 dark:text-gray-200 font-bold truncate mt-0.5">{value}</span>
            </div>
        </div>
    );
}

function renderSpecs(item, category, lang) {
    const TR = lang === 'tr';
    switch(category) {
        case 'cpu': return (
            <>
                <SpecBadge icon="memory" label={TR?'Soket':'Socket'} value={item.socketType} />
                <SpecBadge icon="developer_board" label={TR?'Çekirdek':'Cores'} value={item.coreCount ? `${item.coreCount}C / ${item.threadCount}T` : null} />
                <SpecBadge icon="speed" label={TR?'Hız':'Freq'} value={item.boostClockGHz ? `${item.boostClockGHz} GHz` : null} />
                <SpecBadge icon="bolt" label="TDP" value={item.tdp ? `${item.tdp}W` : null} />
            </>
        );
        case 'motherboard': return (
            <>
                <SpecBadge icon="memory" label={TR?'Soket':'Socket'} value={item.socketType} />
                <SpecBadge icon="straighten" label="RAM" value={item.memoryType} />
                <SpecBadge icon="dns" label={TR?'M.2 Yuvası':'M.2 Slots'} value={item.m2SlotCount} />
                <SpecBadge icon="aspect_ratio" label="Form" value={item.formFactor} />
            </>
        );
        case 'ram': return (
            <>
                <SpecBadge icon="straighten" label="Tip" value={item.memoryType} />
                <SpecBadge icon="speed" label="Hız" value={item.speedMHz ? `${item.speedMHz} MHz` : null} />
                <SpecBadge icon="memory" label="Kapasite" value={item.capacityGB ? `${item.capacityGB} GB` : null} />
                <SpecBadge icon="timer" label="CL" value={item.casLatency ? `CL${item.casLatency}` : null} />
            </>
        );
        case 'gpu': return (
            <>
                <SpecBadge icon="memory" label="VRAM" value={item.vramgb ? `${item.vramgb} GB` : null} />
                <SpecBadge icon="speed" label={TR?'Çekirdek':'Core'} value={item.coreClockMHz ? `${item.coreClockMHz} MHz` : null} />
                <SpecBadge icon="bolt" label="TDP" value={item.tdpWatt ? `${item.tdpWatt}W` : null} />
                <SpecBadge icon="straighten" label={TR?'Uzunluk':'Length'} value={item.lengthMm ? `${item.lengthMm} mm` : null} />
            </>
        );
        case 'case': return (
            <>
                <SpecBadge icon="aspect_ratio" label="Tip" value={item.formFactor} />
                <SpecBadge icon="videogame_asset" label="Max GPU" value={item.maxGPULengthMm ? `${item.maxGPULengthMm} mm` : null} />
                <SpecBadge icon="mode_fan" label="Max Soğutucu" value={item.maxCPUCoolerHeightMm ? `${item.maxCPUCoolerHeightMm} mm` : null} />
            </>
        );
        case 'psu': return (
            <>
                <SpecBadge icon="bolt" label="Güç" value={item.wattageW ? `${item.wattageW}W` : null} />
                <SpecBadge icon="verified" label="Verim" value={item.certification} />
                <SpecBadge icon="cable" label="Kablo" value={item.isModular !== undefined && item.isModular !== null ? (item.isModular ? 'Modüler' : 'Sabit') : null} />
            </>
        );
        case 'storage': return (
            <>
                <SpecBadge icon="sd_storage" label="Kapasite" value={item.capacityGB ? `${item.capacityGB} GB` : null} />
                <SpecBadge icon="aspect_ratio" label="Tip" value={item.formFactor} />
                <SpecBadge icon="download" label="Okuma" value={item.readSpeedMBs ? `${item.readSpeedMBs} MB/s` : null} />
                <SpecBadge icon="upload" label="Yazma" value={item.writeSpeedMBs ? `${item.writeSpeedMBs} MB/s` : null} />
            </>
        );
        case 'cpuCooler': return (
            <>
                <SpecBadge icon="mode_fan" label="Tip" value={item.radiatorSizeMm ? 'Sıvı' : 'Hava'} />
                {item.radiatorSizeMm ? <SpecBadge icon="water_drop" label="Radyatör" value={`${item.radiatorSizeMm} mm`} /> : <SpecBadge icon="height" label="Yükseklik" value={item.heightMm ? `${item.heightMm} mm` : null} />}
                <SpecBadge icon="bolt" label="Max TDP" value={item.tdpCapacityW ? `${item.tdpCapacityW}W` : null} />
            </>
        );
        default: return null;
    }
}

function SkeletonCard() {
    return (
        <div className="group bg-white dark:bg-card-dark p-3 sm:p-4 rounded-xl border border-gray-200 dark:border-gray-700 flex gap-3 sm:gap-6 animate-pulse">
            <div className="w-20 h-20 sm:w-32 sm:h-32 bg-gray-200 dark:bg-gray-800/50 rounded-xl shrink-0"></div>
            <div className="flex-grow min-w-0 flex flex-col justify-between py-0.5 sm:py-1">
                <div>
                    <div className="h-4 sm:h-5 bg-gray-200 dark:bg-gray-800/50 rounded flex w-3/4 mb-2"></div>
                    <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
                        <div className="h-3 bg-gray-200 dark:bg-gray-800/50 rounded w-2/3"></div>
                        <div className="h-3 bg-gray-200 dark:bg-gray-800/50 rounded w-1/2"></div>
                    </div>
                </div>
                <div className="flex items-center justify-between border-t border-gray-100 dark:border-gray-800 pt-3 mt-3">
                    <div className="h-5 bg-gray-200 dark:bg-gray-800/50 rounded w-1/3"></div>
                    <div className="h-9 bg-gray-200 dark:bg-gray-800/50 rounded-lg w-20 sm:w-24"></div>
                </div>
            </div>
        </div>
    );
}
