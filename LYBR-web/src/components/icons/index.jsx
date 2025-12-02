/**
 * LYBR Icon System
 * Centralized Font Awesome icons for consistent usage across the app
 */

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faMusic,
  faMicrophone,
  faSliders,
  faStar,
  faHeadphones,
  faLightbulb,
  faCircleCheck,
  faGuitar,
  faRecordVinyl,
  faDrum,
  faCompactDisc,
  faVolumeHigh,
  faWifi,
  faSnowflake,
  faCouch,
  faMugHot,
  faSquareParking,
  faWheelchair,
  faKey,
  faShieldHalved,
  faDesktop,
  faPlug,
  faCircle,
  faWrench,
  faTableCellsLarge,
  faKeyboard,
} from '@fortawesome/free-solid-svg-icons';

// Studio & Music Icons
export const MusicNote = (props) => <FontAwesomeIcon icon={faMusic} {...props} />;
export const Microphone = (props) => <FontAwesomeIcon icon={faMicrophone} {...props} />;
export const MixerSliders = (props) => <FontAwesomeIcon icon={faSliders} {...props} />;
export const Headphones = (props) => <FontAwesomeIcon icon={faHeadphones} {...props} />;
export const Guitar = (props) => <FontAwesomeIcon icon={faGuitar} {...props} />;
export const RecordVinyl = (props) => <FontAwesomeIcon icon={faRecordVinyl} {...props} />;
export const Drum = (props) => <FontAwesomeIcon icon={faDrum} {...props} />;
export const CompactDisc = (props) => <FontAwesomeIcon icon={faCompactDisc} {...props} />;
export const VolumeHigh = (props) => <FontAwesomeIcon icon={faVolumeHigh} {...props} />;
export const Keyboard = (props) => <FontAwesomeIcon icon={faKeyboard} {...props} />;

// Amenities Icons
export const Wifi = (props) => <FontAwesomeIcon icon={faWifi} {...props} />;
export const Snowflake = (props) => <FontAwesomeIcon icon={faSnowflake} {...props} />;
export const Couch = (props) => <FontAwesomeIcon icon={faCouch} {...props} />;
export const Coffee = (props) => <FontAwesomeIcon icon={faMugHot} {...props} />;
export const Parking = (props) => <FontAwesomeIcon icon={faSquareParking} {...props} />;
export const Wheelchair = (props) => <FontAwesomeIcon icon={faWheelchair} {...props} />;
export const KeyIcon = (props) => <FontAwesomeIcon icon={faKey} {...props} />;
export const Shield = (props) => <FontAwesomeIcon icon={faShieldHalved} {...props} />;

// Tech Icons
export const Desktop = (props) => <FontAwesomeIcon icon={faDesktop} {...props} />;
export const Plug = (props) => <FontAwesomeIcon icon={faPlug} {...props} />;
export const Circle = (props) => <FontAwesomeIcon icon={faCircle} {...props} />;
export const Wrench = (props) => <FontAwesomeIcon icon={faWrench} {...props} />;
export const Grid = (props) => <FontAwesomeIcon icon={faTableCellsLarge} {...props} />;

// Rating & Feedback
export const Star = (props) => <FontAwesomeIcon icon={faStar} {...props} />;

// UI Icons
export const Lightbulb = (props) => <FontAwesomeIcon icon={faLightbulb} {...props} />;
export const CheckCircle = (props) => <FontAwesomeIcon icon={faCircleCheck} {...props} />;

// Star Rating Component
export function StarRating({ rating = 5, maxRating = 5, className = 'flex gap-0.5' }) {
  return (
    <div className={className}>
      {[...Array(maxRating)].map((_, i) => (
        <Star
          key={i}
          className={`w-4 h-4 ${i < rating ? 'text-warning' : 'text-ink/20'}`}
        />
      ))}
    </div>
  );
}
