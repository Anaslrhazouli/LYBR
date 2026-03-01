import { useTranslation } from 'react-i18next';
import { Card } from './ui';
import {
  Microphone,
  Guitar,
  Headphones,
  MixerSliders,
  Keyboard,
  Drum,
  VolumeHigh,
  Desktop,
  Plug,
  Snowflake,
  Wifi,
  Couch,
  Coffee,
  Parking,
  Wheelchair,
  KeyIcon,
  Shield,
  Circle,
  Wrench,
  Grid,
} from './icons';

// Equipment icon mapping
const EQUIPMENT_ICONS = {
  // Recording
  'Microphone (Condenser)': Microphone,
  'Microphone (Dynamic)': Microphone,
  'Audio Interface': MixerSliders,
  'Preamp': MixerSliders,
  'Mixing Console': MixerSliders,
  'Studio Monitors': VolumeHigh,
  'Headphones': Headphones,
  'Pop Filter': Circle,
  'Shock Mount': Wrench,
  'Acoustic Panels': Grid,
  // Instruments
  'Piano/Keyboard': Keyboard,
  'Electric Guitar': Guitar,
  'Acoustic Guitar': Guitar,
  'Bass Guitar': Guitar,
  'Drum Kit': Drum,
  'Synthesizer': Keyboard,
  'MIDI Controller': MixerSliders,
  'Violin': Guitar,
  'Trumpet': VolumeHigh,
  'Saxophone': VolumeHigh,
  // Software
  'Pro Tools': Desktop,
  'Logic Pro': Desktop,
  'Ableton Live': Desktop,
  'FL Studio': Desktop,
  'Cubase': Desktop,
  'Studio One': Desktop,
  'Plugin Collection': Plug,
  // Amenities
  'Air Conditioning': Snowflake,
  'WiFi': Wifi,
  'Lounge Area': Couch,
  'Kitchenette': Coffee,
  'Parking': Parking,
  'Wheelchair Access': Wheelchair,
  '24/7 Access': KeyIcon,
  'Security': Shield,
};

// Category labels for grouping
const CATEGORY_LABELS = {
  'Recording': { label: 'Recording Gear', icon: Microphone },
  'Instruments': { label: 'Instruments', icon: Guitar },
  'Software & DAW': { label: 'Software & DAW', icon: Desktop },
  'Amenities': { label: 'Amenities', icon: Couch },
};

/**
 * EquipmentDisplay - Shows studio equipment grouped by category
 * @param {Array} equipments - Array of equipment objects { id, name, category, quantity }
 */
function EquipmentDisplay({ equipments }) {
  const { t } = useTranslation();
  // Group equipment by category
  const grouped = equipments.reduce((acc, item) => {
    const cat = item.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  const categories = Object.keys(grouped);

  return (
    <Card>
      <Card.Header>
        <p className="text-xs uppercase tracking-widest text-primary">{t('equipment.whatsAvailable')}</p>
        <h2 className="font-display text-2xl text-dark">{t('equipment.title')}</h2>
      </Card.Header>
      <Card.Body className="space-y-6">
        {categories.map((cat) => {
          const catInfo = CATEGORY_LABELS[cat] || { label: cat, icon: MixerSliders };
          const CatIcon = catInfo.icon;
          
          return (
            <div key={cat}>
              <div className="flex items-center gap-2 mb-3">
                <CatIcon className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-dark uppercase tracking-wide">
                  {t(`equipment.categoryLabels.${cat}`)}
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {grouped[cat].map((item) => {
                  const ItemIcon = EQUIPMENT_ICONS[item.name] || MixerSliders;
                  return (
                    <div
                      key={item.id || item.name}
                      className="flex items-center gap-3 p-3 rounded-xl bg-surface border border-dark/5 hover:border-primary/20 transition-colors"
                    >
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                        <ItemIcon className="w-4 h-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-dark truncate">{t(`equipment.items.${item.name}`)}</p>
                        {item.quantity > 1 && (
                          <p className="text-xs text-muted">×{item.quantity}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </Card.Body>
    </Card>
  );
}

export default EquipmentDisplay;
