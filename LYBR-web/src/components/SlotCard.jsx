import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { getDateLocale } from '../i18n';
import { Clock } from './icons';

const RED = '#FB350E';

function SlotCard({ slot, pricePerHour, onClick }) {
  const { t } = useTranslation();
  const start = typeof slot.start === 'string' ? parseISO(slot.start) : new Date(slot.start);
  const end = typeof slot.end === 'string' ? parseISO(slot.end) : new Date(slot.end);
  const durationH = (end - start) / (1000 * 60 * 60);
  const totalPrice = pricePerHour ? (durationH * Number(pricePerHour)).toFixed(0) : null;

  return (
    <button
      onClick={() => onClick?.(slot)}
      className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-dark/[0.02] hover:bg-primary/5 border border-dark/8 hover:border-primary/25 transition-all group"
    >
      <div className="flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
          style={{ backgroundColor: `${RED}10` }}
        >
          <Clock className="w-3.5 h-3.5" style={{ color: RED }} />
        </div>
        <div className="text-left">
          <p className="text-sm font-bold text-dark">
            {format(start, 'HH:mm', { locale: getDateLocale() })} – {format(end, 'HH:mm', { locale: getDateLocale() })}
          </p>
          <p className="text-[11px] text-muted mt-0.5">
            {durationH}h{totalPrice ? ` · ${totalPrice}€` : ''}
          </p>
        </div>
      </div>
      <span
        className="px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wide opacity-0 group-hover:opacity-100 transition-opacity"
        style={{ backgroundColor: `${RED}10`, color: RED }}
      >
        {t('booking.chooseHours', 'Choose hours')}
      </span>
    </button>
  );
}

export default SlotCard;
