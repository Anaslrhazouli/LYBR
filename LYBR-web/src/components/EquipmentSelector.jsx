import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Microphone,
  MixerSliders,
  VolumeHigh,
  Headphones,
  Circle,
  Wrench,
  Grid,
  Keyboard,
  Guitar,
  Drum,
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
  Check,
} from './icons';

// Icon component wrapper for consistent sizing
const EquipIcon = ({ icon: Icon, className = '' }) => (
  <Icon className={`w-5 h-5 ${className}`} />
);

// Predefined equipment categories with suggestions (Airbnb-style)
const EQUIPMENT_CATEGORIES = {
  'Recording': [
    { name: 'Microphone (Condenser)', icon: Microphone },
    { name: 'Microphone (Dynamic)', icon: Microphone },
    { name: 'Audio Interface', icon: MixerSliders },
    { name: 'Preamp', icon: MixerSliders },
    { name: 'Mixing Console', icon: MixerSliders },
    { name: 'Studio Monitors', icon: VolumeHigh },
    { name: 'Headphones', icon: Headphones },
    { name: 'Pop Filter', icon: Circle },
    { name: 'Shock Mount', icon: Wrench },
    { name: 'Acoustic Panels', icon: Grid },
  ],
  'Instruments': [
    { name: 'Piano/Keyboard', icon: Keyboard },
    { name: 'Electric Guitar', icon: Guitar },
    { name: 'Acoustic Guitar', icon: Guitar },
    { name: 'Bass Guitar', icon: Guitar },
    { name: 'Drum Kit', icon: Drum },
    { name: 'Synthesizer', icon: Keyboard },
    { name: 'MIDI Controller', icon: MixerSliders },
    { name: 'Violin', icon: Guitar },
    { name: 'Trumpet', icon: VolumeHigh },
    { name: 'Saxophone', icon: VolumeHigh },
  ],
  'Software & DAW': [
    { name: 'Pro Tools', icon: Desktop },
    { name: 'Logic Pro', icon: Desktop },
    { name: 'Ableton Live', icon: Desktop },
    { name: 'FL Studio', icon: Desktop },
    { name: 'Cubase', icon: Desktop },
    { name: 'Studio One', icon: Desktop },
    { name: 'Plugin Collection', icon: Plug },
  ],
  'Amenities': [
    { name: 'Air Conditioning', icon: Snowflake },
    { name: 'WiFi', icon: Wifi },
    { name: 'Lounge Area', icon: Couch },
    { name: 'Kitchenette', icon: Coffee },
    { name: 'Parking', icon: Parking },
    { name: 'Wheelchair Access', icon: Wheelchair },
    { name: '24/7 Access', icon: KeyIcon },
    { name: 'Security', icon: Shield },
  ],
};

/**
 * EquipmentSelector - Airbnb-style equipment picker
 * @param {Array} selected - Array of selected equipment objects { name, category, quantity }
 * @param {Function} onChange - Callback when selection changes
 */
function EquipmentSelector({ selected = [], onChange }) {
  const { t } = useTranslation();
  const [activeCategory, setActiveCategory] = useState('Recording');

  const isSelected = (name) => selected.some(e => e.name === name);

  const toggleEquipment = (name, category) => {
    if (isSelected(name)) {
      onChange(selected.filter(e => e.name !== name));
    } else {
      onChange([...selected, { name, category, quantity: 1 }]);
    }
  };

  const updateQuantity = (name, quantity) => {
    onChange(selected.map(e => 
      e.name === name ? { ...e, quantity: Math.max(1, quantity) } : e
    ));
  };

  const categories = Object.keys(EQUIPMENT_CATEGORIES);

  return (
    <div className="space-y-4">
      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => {
          const count = selected.filter(e => e.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                activeCategory === cat
                  ? 'bg-dark text-white'
                  : 'bg-dark/5 text-dark/70 hover:bg-dark/10'
              }`}
            >
              {t(`equipment.categories.${cat}`)}
              {count > 0 && (
                <span className="ml-1.5 bg-primary text-white text-xs px-1.5 py-0.5 rounded-full">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Equipment Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {EQUIPMENT_CATEGORIES[activeCategory].map((item) => {
          const isActive = isSelected(item.name);
          const equipment = selected.find(e => e.name === item.name);
          
          return (
            <div
              key={item.name}
              className={`relative rounded-xl border-2 transition-all cursor-pointer ${
                isActive
                  ? 'border-primary bg-primary/5'
                  : 'border-dark/10 hover:border-dark/20 bg-surface-raised'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleEquipment(item.name, activeCategory)}
                className="w-full p-4 text-left"
              >
                <div className="flex items-start gap-3">
                  <span className="text-primary/70">
                    <EquipIcon icon={item.icon} />
                  </span>
                  <span className={`text-sm font-medium leading-tight ${
                    isActive ? 'text-dark' : 'text-dark/70'
                  }`}>
                    {t(`equipment.items.${item.name}`)}
                  </span>
                </div>
                
                {/* Checkmark */}
                {isActive && (
                  <div className="absolute top-2 right-2 w-5 h-5 bg-primary rounded-full flex items-center justify-center">
                    <Check className="w-3 h-3 text-white" />
                  </div>
                )}
              </button>

              {/* Quantity Selector (only when selected) */}
              {isActive && (
                <div className="px-4 pb-3 flex items-center gap-2">
                  <span className="text-xs text-dark/50">{t('equipment.qty')}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateQuantity(item.name, (equipment?.quantity || 1) - 1);
                      }}
                      className="w-6 h-6 rounded-full bg-dark/10 hover:bg-dark/20 flex items-center justify-center text-dark"
                    >
                      −
                    </button>
                    <span className="w-6 text-center text-sm font-medium">
                      {equipment?.quantity || 1}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateQuantity(item.name, (equipment?.quantity || 1) + 1);
                      }}
                      className="w-6 h-6 rounded-full bg-dark/10 hover:bg-dark/20 flex items-center justify-center text-dark"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Summary */}
      {selected.length > 0 && (
        <div className="mt-4 p-4 rounded-xl bg-dark/5 border border-dark/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-dark">
              {t('equipment.selectedCount', { count: selected.length })}
            </span>
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs text-primary hover:text-primary/80"
            >
              {t('equipment.clearAll')}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {selected.map((item) => (
              <span
                key={item.name}
                className="inline-flex items-center gap-1 px-3 py-1 bg-surface-raised rounded-full text-sm border border-dark/10"
              >
                {t(`equipment.items.${item.name}`)}
                {item.quantity > 1 && (
                  <span className="text-xs text-dark/50">×{item.quantity}</span>
                )}
                <button
                  type="button"
                  onClick={() => toggleEquipment(item.name, item.category)}
                  className="ml-1 text-dark/40 hover:text-primary"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default EquipmentSelector;
