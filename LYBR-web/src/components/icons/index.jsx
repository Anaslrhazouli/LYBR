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
  faCamera,
  faRightFromBracket,
  // Notification Icons
  faBell,
  faCalendarPlus,
  faCircleXmark,
  faCalendarMinus,
  faClock,
  faCheck,
  faCheckDouble,
  faTrash,
  // UI Icons
  faXmark,
  faChevronLeft,
  faChevronRight,
  faChevronDown,
  faChevronUp,
  faArrowLeft,
  faArrowRight,
  faMagnifyingGlass,
  faFilter,
  faLocationDot,
  faMoneyBill,
  faCalendar,
  faCalendarDays,
  faList,
  faPen,
  faPlus,
  faMinus,
  faShare,
  faUser,
  faEnvelope,
  faLock,
  faSpinner,
  faEllipsisVertical,
  faCircleInfo,
  // Payment Icons
  faCreditCard,
  faMoneyCheckDollar,
  faReceipt,
  faExclamationTriangle,
  faEuroSign,
  // Payout Icons
  faBuildingColumns,
  faWallet,
  faArrowTrendUp,
  faCircleExclamation,
  faLink,
  faBars,
  faMapLocationDot,
  faPhone,
  faHeart,
} from '@fortawesome/free-solid-svg-icons';
import { faStar as faStarRegular, faHeart as faHeartRegular } from '@fortawesome/free-regular-svg-icons';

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

// Notification Icons
export const Bell = (props) => <FontAwesomeIcon icon={faBell} {...props} />;
export const CalendarPlus = (props) => <FontAwesomeIcon icon={faCalendarPlus} {...props} />;
export const CircleXmark = (props) => <FontAwesomeIcon icon={faCircleXmark} {...props} />;
export const Clock = (props) => <FontAwesomeIcon icon={faClock} {...props} />;
export const Check = (props) => <FontAwesomeIcon icon={faCheck} {...props} />;
export const CheckDouble = (props) => <FontAwesomeIcon icon={faCheckDouble} {...props} />;
export const Trash = (props) => <FontAwesomeIcon icon={faTrash} {...props} />;

// Navigation & UI Icons
export const Xmark = (props) => <FontAwesomeIcon icon={faXmark} {...props} />;
export const ChevronLeft = (props) => <FontAwesomeIcon icon={faChevronLeft} {...props} />;
export const ChevronRight = (props) => <FontAwesomeIcon icon={faChevronRight} {...props} />;
export const ChevronDown = (props) => <FontAwesomeIcon icon={faChevronDown} {...props} />;
export const ChevronUp = (props) => <FontAwesomeIcon icon={faChevronUp} {...props} />;
export const ArrowLeft = (props) => <FontAwesomeIcon icon={faArrowLeft} {...props} />;
export const ArrowRight = (props) => <FontAwesomeIcon icon={faArrowRight} {...props} />;
export const Search = (props) => <FontAwesomeIcon icon={faMagnifyingGlass} {...props} />;
export const Filter = (props) => <FontAwesomeIcon icon={faFilter} {...props} />;
export const LocationDot = (props) => <FontAwesomeIcon icon={faLocationDot} {...props} />;
export const MoneyBill = (props) => <FontAwesomeIcon icon={faMoneyBill} {...props} />;
export const Calendar = (props) => <FontAwesomeIcon icon={faCalendar} {...props} />;
export const CalendarDays = (props) => <FontAwesomeIcon icon={faCalendarDays} {...props} />;
export const List = (props) => <FontAwesomeIcon icon={faList} {...props} />;
export const Pen = (props) => <FontAwesomeIcon icon={faPen} {...props} />;
export const Plus = (props) => <FontAwesomeIcon icon={faPlus} {...props} />;
export const Minus = (props) => <FontAwesomeIcon icon={faMinus} {...props} />;
export const Heart = (props) => <FontAwesomeIcon icon={faHeartRegular} {...props} />;
export const HeartFilled = (props) => <FontAwesomeIcon icon={faHeart} {...props} />;
export const HeartOutline = (props) => <FontAwesomeIcon icon={faHeartRegular} {...props} />;
export const Share = (props) => <FontAwesomeIcon icon={faShare} {...props} />;
export const User = (props) => <FontAwesomeIcon icon={faUser} {...props} />;
export const Envelope = (props) => <FontAwesomeIcon icon={faEnvelope} {...props} />;
export const Lock = (props) => <FontAwesomeIcon icon={faLock} {...props} />;
export const Spinner = (props) => <FontAwesomeIcon icon={faSpinner} spin {...props} />;
export const EllipsisVertical = (props) => <FontAwesomeIcon icon={faEllipsisVertical} {...props} />;
export const CircleInfo = (props) => <FontAwesomeIcon icon={faCircleInfo} {...props} />;
export const StarOutline = (props) => <FontAwesomeIcon icon={faStarRegular} {...props} />;

// Payment Icons
export const CreditCard = (props) => <FontAwesomeIcon icon={faCreditCard} {...props} />;
export const MoneyCheck = (props) => <FontAwesomeIcon icon={faMoneyCheckDollar} {...props} />;
export const Receipt = (props) => <FontAwesomeIcon icon={faReceipt} {...props} />;
export const AlertTriangle = (props) => <FontAwesomeIcon icon={faExclamationTriangle} {...props} />;

// Payout Icons
export const Bank = (props) => <FontAwesomeIcon icon={faBuildingColumns} {...props} />;
export const Wallet = (props) => <FontAwesomeIcon icon={faWallet} {...props} />;
export const TrendUp = (props) => <FontAwesomeIcon icon={faArrowTrendUp} {...props} />;
export const CircleExclamation = (props) => <FontAwesomeIcon icon={faCircleExclamation} {...props} />;
export const LinkIcon = (props) => <FontAwesomeIcon icon={faLink} {...props} />;
export const Euro = (props) => <FontAwesomeIcon icon={faEuroSign} {...props} />;
export const Camera = (props) => <FontAwesomeIcon icon={faCamera} {...props} />;
export const SignOut = (props) => <FontAwesomeIcon icon={faRightFromBracket} {...props} />;
export const Menu = (props) => <FontAwesomeIcon icon={faBars} {...props} />;
export const MapLocationDot = (props) => <FontAwesomeIcon icon={faMapLocationDot} {...props} />;
export const Phone = (props) => <FontAwesomeIcon icon={faPhone} {...props} />;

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
