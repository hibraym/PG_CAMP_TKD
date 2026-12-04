'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface DatePickerCalendarProps {
  value: string; // Formato YYYY-MM-DD o ''
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  minDate?: string; // Formato YYYY-MM-DD
  maxDate?: string; // Formato YYYY-MM-DD
  minYear?: number;
  maxYear?: number;
  error?: boolean;
  compact?: boolean;
  className?: string;
  ariaLabel?: string;
}

const MESES_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const MESES_CORTOS_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

// Semana iniciando en Lunes (estándar Bolivia / Latinoamérica)
const DIAS_SEMANA = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function parseIsoDate(iso?: string): { year: number; month: number; day: number } | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const test = new Date(y, m - 1, d);
  if (
    test.getFullYear() !== y ||
    test.getMonth() !== m - 1 ||
    test.getDate() !== d
  ) {
    return null;
  }
  return { year: y, month: m - 1, day: d };
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  const d = String(parsed.day).padStart(2, '0');
  const m = String(parsed.month + 1).padStart(2, '0');
  return `${d}/${m}/${parsed.year}`;
}

function formatShortDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) return '';
  return `${parsed.day} ${MESES_CORTOS_ES[parsed.month]}. ${parsed.year}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export default function DatePickerCalendar({
  value,
  onChange,
  placeholder = 'Seleccionar fecha',
  required = false,
  disabled = false,
  minDate,
  maxDate,
  minYear = 1930,
  maxYear = new Date().getFullYear() + 10,
  error = false,
  compact = false,
  className = '',
  ariaLabel,
}: DatePickerCalendarProps) {
  const todayIso = useMemo(() => getTodayIso(), []);
  const parsedValue = useMemo(() => parseIsoDate(value), [value]);

  const [abierto, setAbierto] = useState(false);
  const [mounted, setMounted] = useState(false);

  const initialDate = parsedValue ?? parseIsoDate(todayIso)!;
  const [viewYear, setViewYear] = useState<number>(initialDate.year);
  const [viewMonth, setViewMonth] = useState<number>(initialDate.month);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const [popoverCoords, setPopoverCoords] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sincronizar mes/año visible cuando cambia el value externamente o al abrir
  useEffect(() => {
    if (abierto) {
      const target = parseIsoDate(value) ?? parseIsoDate(todayIso)!;
      setViewYear(target.year);
      setViewMonth(target.month);
    }
  }, [abierto, value, todayIso]);

  const calcularPosicion = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popoverWidth = 288; // w-72
    const popoverHeight = 336;
    const margin = 8;

    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= popoverHeight + margin || rect.top < popoverHeight + margin
        ? Math.min(rect.bottom + 6, window.innerHeight - popoverHeight - margin)
        : Math.max(margin, rect.top - popoverHeight - 6);

    const left = Math.max(
      margin,
      Math.min(rect.left, window.innerWidth - popoverWidth - margin)
    );

    setPopoverCoords({ top: Math.max(margin, top), left });
  }, []);

  useEffect(() => {
    if (!abierto) return;
    calcularPosicion();

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setAbierto(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAbierto(false);
        triggerRef.current?.focus();
      }
    };

    const handleReposition = () => {
      calcularPosicion();
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [abierto, calcularPosicion]);

  const yearsList = useMemo(() => {
    const start = Math.min(minYear, viewYear);
    const end = Math.max(maxYear, viewYear);
    const list: number[] = [];
    for (let y = end; y >= start; y--) {
      list.push(y);
    }
    return list;
  }, [minYear, maxYear, viewYear]);

  const isDateDisabled = useCallback(
    (iso: string) => {
      if (minDate && iso < minDate) return true;
      if (maxDate && iso > maxDate) return true;
      return false;
    },
    [minDate, maxDate]
  );

  // Construir cuadrícula de 42 celdas (6 semanas x 7 días) iniciando en Lunes
  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const jsWeekday = firstOfMonth.getDay(); // 0=Dom, 1=Lun, ..., 6=Sab
    const leadingDays = (jsWeekday + 6) % 7; // 0=Lun, ..., 6=Dom

    const daysInCurrent = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDate = new Date(viewYear, viewMonth, 0);
    const prevYear = prevMonthDate.getFullYear();
    const prevMonth = prevMonthDate.getMonth();
    const daysInPrev = prevMonthDate.getDate();

    const nextMonthDate = new Date(viewYear, viewMonth + 1, 1);
    const nextYear = nextMonthDate.getFullYear();
    const nextMonth = nextMonthDate.getMonth();

    const cells: Array<{
      iso: string;
      day: number;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = leadingDays - 1; i >= 0; i--) {
      const d = daysInPrev - i;
      cells.push({
        iso: toIsoDate(prevYear, prevMonth, d),
        day: d,
        inCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInCurrent; d++) {
      cells.push({
        iso: toIsoDate(viewYear, viewMonth, d),
        day: d,
        inCurrentMonth: true,
      });
    }

    let nextDay = 1;
    while (cells.length < 42) {
      cells.push({
        iso: toIsoDate(nextYear, nextMonth, nextDay),
        day: nextDay,
        inCurrentMonth: false,
      });
      nextDay++;
    }

    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectDay = (iso: string) => {
    if (isDateDisabled(iso)) return;
    onChange(iso);
    setAbierto(false);
  };

  const handleSelectToday = () => {
    if (isDateDisabled(todayIso)) return;
    onChange(todayIso);
    const parsedToday = parseIsoDate(todayIso)!;
    setViewYear(parsedToday.year);
    setViewMonth(parsedToday.month);
    setAbierto(false);
  };

  const displayText = formatDisplayDate(value);

  const borderClass = error
    ? 'border-red-500 focus:border-red-400'
    : abierto
      ? 'border-blue-500 ring-1 ring-blue-500/40'
      : 'border-slate-800 hover:border-slate-700 focus:border-blue-500';

  const sizeClass = compact
    ? 'px-2 py-1 text-[11px] rounded min-w-[116px]'
    : 'px-2.5 py-2 text-xs rounded-lg';

  return (
    <div className={`relative ${compact ? 'inline-block' : 'w-full'}`}>
      {/* Input oculto para mantener validación nativa HTML5 cuando required=true */}
      {required && (
        <input
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          required
          value={value}
          onChange={() => {}}
          className="opacity-0 pointer-events-none absolute inset-0 w-full h-full"
        />
      )}

      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel || placeholder}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        onClick={() => {
          if (!disabled) setAbierto((prev) => !prev);
        }}
        className={`group w-full flex items-center justify-between gap-1.5 bg-slate-950 border text-left transition focus:outline-none ${sizeClass} ${borderClass} ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
        } ${className}`}
      >
        <span
          className={`truncate font-mono ${
            displayText ? 'text-white' : 'text-slate-500 font-sans'
          }`}
        >
          {displayText || placeholder}
        </span>
        <CalendarIcon
          className={`flex-shrink-0 transition ${
            compact ? 'w-3.5 h-3.5' : 'w-4 h-4'
          } ${
            abierto
              ? 'text-blue-400'
              : 'text-slate-400 group-hover:text-blue-400'
          }`}
        />
      </button>

      {mounted &&
        abierto &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Selector de fecha"
            style={{
              position: 'fixed',
              top: popoverCoords.top,
              left: popoverCoords.left,
              zIndex: 9999,
            }}
            className="w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl shadow-black/70 p-3 text-xs text-slate-100 select-none"
          >
            {/* Cabecera: navegación de mes + selectores de Mes y Año */}
            <div className="flex items-center justify-between gap-1 mb-2.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                title="Mes anterior"
                className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1 flex-1 justify-center">
                <select
                  aria-label="Mes"
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="bg-slate-950 border border-slate-700 rounded-md px-1.5 py-1 text-[11px] font-semibold text-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {MESES_ES.map((mes, idx) => (
                    <option key={mes} value={idx}>
                      {mes}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Año"
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="bg-slate-950 border border-slate-700 rounded-md px-1.5 py-1 text-[11px] font-semibold text-white font-mono focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  {yearsList.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                title="Mes siguiente"
                className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Encabezados de días de la semana */}
            <div className="grid grid-cols-7 gap-0.5 mb-1 text-center">
              {DIAS_SEMANA.map((dia) => (
                <div
                  key={dia}
                  className="text-[10px] font-bold uppercase tracking-wider text-slate-400 py-1"
                >
                  {dia}
                </div>
              ))}
            </div>

            {/* Cuadrícula de días */}
            <div className="grid grid-cols-7 gap-0.5">
              {calendarDays.map((cell) => {
                const isSelected = cell.iso === value;
                const isToday = cell.iso === todayIso;
                const isCellDisabled = isDateDisabled(cell.iso);

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={isCellDisabled}
                    onClick={() => handleSelectDay(cell.iso)}
                    className={`h-8 w-full rounded-lg text-[11px] font-medium transition flex items-center justify-center ${
                      isCellDisabled
                        ? 'text-slate-700 cursor-not-allowed'
                        : isSelected
                          ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-900/60 ring-1 ring-blue-400'
                          : isToday
                            ? 'bg-emerald-950/60 border border-emerald-500/70 text-emerald-300 font-bold hover:bg-emerald-900/70'
                            : cell.inCurrentMonth
                              ? 'text-slate-200 hover:bg-slate-800 hover:text-white'
                              : 'text-slate-600 hover:bg-slate-800/60 hover:text-slate-300'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Pie del calendario: fecha actual, botón Hoy, Limpiar y Cerrar */}
            <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400 truncate">
                {value ? formatShortDate(value) : 'Sin seleccionar'}
              </span>

              <div className="flex items-center gap-1.5">
                {!isDateDisabled(todayIso) && (
                  <button
                    type="button"
                    onClick={handleSelectToday}
                    className="px-2 py-1 rounded-md bg-blue-950/80 hover:bg-blue-900 text-blue-300 border border-blue-800/70 text-[10px] font-semibold transition"
                  >
                    Hoy
                  </button>
                )}
                {!required && value && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange('');
                      setAbierto(false);
                    }}
                    className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-medium transition"
                  >
                    Limpiar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAbierto(false)}
                  title="Cerrar calendario"
                  className="p-1 rounded-md bg-slate-800/70 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
